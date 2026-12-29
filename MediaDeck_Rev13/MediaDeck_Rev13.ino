#include "USB.h"
#include "USBHIDConsumerControl.h"
#include <FastLED.h>
#include <Wire.h>
#include <U8g2lib.h>
#include <RTClib.h>
#include <Adafruit_DRV2605.h>
#include <Preferences.h>
#include <math.h>
#include <ctype.h>
#include <stdlib.h>
#include <string.h>

// ESP32-S3 / Arduino ESP32 core 3.x. See README for setup.
constexpr int ENC_A=5, ENC_B=6, ENC_SW=7, BTN_BACK=15, BTN_PLAY=16, BTN_NEXT=17;
constexpr int TOUCH=4, SDA_PIN=8, SCL_PIN=9, LED_PIN=47, LED_COUNT=16;
constexpr int DETENT=2, LED_OFFSET=-1, EXCLUDED=3;
USBHIDConsumerControl media;
U8G2_SSD1309_128X64_NONAME0_F_HW_I2C oled(U8G2_R2,U8X8_PIN_NONE);
RTC_DS3231 rtc;
Adafruit_DRV2605 drv;
Preferences prefs;
CRGB leds[LED_COUNT];
bool hasRTC=false, hasHaptics=false, night=false;
bool muted=false, haveVolume=false, playing=false, havePlaying=false;
int volume=50;
float uiVolume=50.0f;
char appName[32]="AUDIO";
float rawPeak=0, meter=0, holdPeak=0;
uint32_t peakAt=0, holdAt=0;
bool havePeak=false;
uint32_t lastRx=0;
bool linked() { return lastRx && millis()-lastRx<5000; }
DateTime clockCache(2000,1,1,0,0,0);
bool clockValid=false, clockNeedsSync=true;

enum Page { CLOCK_PAGE, MEDIA_PAGE, SETTINGS_PAGE };
Page page=CLOCK_PAGE, returnPage=CLOCK_PAGE;
enum Action { NONE, PREVIOUS, TOGGLE_PLAY, NEXT_TRACK, MUTE_ACTION, VOLUME_ACTION };
void showAction(Action a,int dir);
Action action=NONE;
Action flashAction=NONE;
uint32_t flashAt=0;
uint32_t actionAt=0, lastFrame=0, lastScreen=0, revealAt=0;
bool revealing=false, redraw=true;
int direction=0;
float ringVolume=50, ringAudio=0, ringGlow=1;
uint32_t ringActionAt=0;
Action ringAction=NONE;
float pulseFrom=0;

// Settings are persisted only when leaving settings or confirming an edit.
int brightness=80, palette=0, ringMode=0, hapticOn=1, hapticFeel=1;
int sensitivity=1, decay=1, clock24=1;
const char* palettes[]={"Ocean","Violet","Amber","Mint","Ice","Sunset","Rainbow"};
const char* modes[]={"Volume","Audio","Ambient","Off"};
const char* feels[]={"Light","Medium","Firm"};
const char* gains[]={"Low","Normal","High","Max"};
const char* decays[]={"Slow","Normal","Fast"};
const char* names[]={"Brightness","Palette","Ring mode","Haptics","Haptic feel",
                     "Test haptic","Meter gain","Meter decay","24h clock","Exit"};
constexpr int ITEM_COUNT=10;
int selected=0;
bool editing=false;
const float gainValues[]={0.6f,1.0f,1.7f,2.8f};
constexpr uint32_t ACTION_MS=1100, FLASH_MS=700, REVEAL_MS=240;

bool ageOver(uint32_t now,uint32_t then,uint32_t interval) {
  return uint32_t(now-then)>=interval;
}
void savePrefs() {
  prefs.putInt("bright",brightness); prefs.putInt("palette",palette);
  prefs.putInt("ring",ringMode); prefs.putInt("hap",hapticOn);
  prefs.putInt("feel",hapticFeel); prefs.putInt("gain",sensitivity);
  prefs.putInt("decay",decay); prefs.putInt("clock24",clock24);
}
void loadPrefs() {
  prefs.begin("mediadeck8",false);
  brightness=constrain(prefs.getInt("bright",80),5,200);
  palette=constrain(prefs.getInt("palette",0),0,6);
  ringMode=constrain(prefs.getInt("ring",0),0,3);
  hapticOn=constrain(prefs.getInt("hap",1),0,1);
  hapticFeel=constrain(prefs.getInt("feel",1),0,2);
  sensitivity=constrain(prefs.getInt("gain",1),0,3);
  decay=constrain(prefs.getInt("decay",1),0,2);
  clock24=constrain(prefs.getInt("clock24",1),0,1);
}

// Internal library effects. No auto-calibration or playback at boot.
// Effect selection changes the feel, without changing motor voltage limits.
void haptic(int kind,bool force) {
  if(!hasHaptics || (!hapticOn && !force)) return;
  static uint32_t lastTick=0;
  uint32_t now=millis();
  if(kind==0 && !ageOver(now,lastTick,60)) return;
  if(kind==0) lastTick=now;
  const uint8_t click[]={3,2,1};  // strong click 30/60/100%
  const uint8_t soft[]={9,8,7};   // soft bump 30/60/100%
  uint8_t e=(kind==0 ? soft[hapticFeel] : click[hapticFeel]);
  drv.stop();
  drv.setWaveform(0,e);
  if(kind==2 || kind==3 || kind==5) {
    drv.setWaveform(1,kind==2 ? 0x85 : (kind==3 ? 0x8C : 0x88));
    drv.setWaveform(2,e);
    if(kind==5) {
      drv.setWaveform(3,0x88); drv.setWaveform(4,e); drv.setWaveform(5,0);
    } else drv.setWaveform(3,0);
  } else drv.setWaveform(1,0);
  drv.go();
}
void sendKey(uint16_t key) { media.press(key); media.release(); }

void startReveal() {
  revealAt=millis(); revealing=true; redraw=true;
}
float pulseLevel(uint32_t now) {
  if(ringAction==NONE) return 0;
  uint32_t age=now-ringActionAt;
  if(age<38) {
    float t=age/38.0f;
    return pulseFrom+(1-pulseFrom)*(1-(1-t)*(1-t));
  }
  if(age<238) {
    float t=(age-38)/200.0f;
    return (1-t)*(1-t);
  }
  return 0;
}
void setPage(int p) {
  page=(Page)p; startReveal();
}
void showAction(Action a,int dir) {
  night=false;
  direction=dir; actionAt=millis();
  pulseFrom=pulseLevel(actionAt);
  // Volume is represented by the smoothly updated ring fill only.
  // Do not retrigger an action pulse for every encoder detent.
  ringAction=(a==VOLUME_ACTION) ? NONE : a;
  ringActionAt=actionAt;
  if(page!=CLOCK_PAGE && !(a==MUTE_ACTION && muted)) {
    action=NONE;
    if(a!=VOLUME_ACTION) { flashAction=a; flashAt=actionAt; }
    revealing=false; redraw=true;
    return;
  }
  action=a;
  revealing=false; redraw=true;
}
void finishAction() {
  action=NONE; startReveal();
}
void openSettings() {
  if(page==SETTINGS_PAGE) return;
  returnPage=page; selected=0; editing=false;
  action=NONE; night=false; setPage(SETTINGS_PAGE); haptic(5,false);
}
void exitSettings() {
  editing=false; savePrefs(); setPage(returnPage); haptic(5,false);
}
void changeSetting(int delta) {
  switch(selected) {
    case 0: brightness=constrain(brightness+delta*5,5,200); break;
    case 1: palette=(palette+delta%7+7)%7; break;
    case 2: ringMode=(ringMode+delta%4+4)%4; break;
    case 3: hapticOn=!hapticOn; break;
    case 4: hapticFeel=constrain(hapticFeel+delta,0,2); break;
    case 6: sensitivity=constrain(sensitivity+delta,0,3); break;
    case 7: decay=constrain(decay+delta,0,2); break;
    case 8: clock24=!clock24; break;
  }
  redraw=true;
}
void selectSetting() {
  if(selected==9) { exitSettings(); return; }
  if(selected==5) { haptic(5,true); return; }
  editing=!editing;
  if(!editing) { savePrefs(); haptic(5,false); } else haptic(0,false);
  redraw=true;
}

portMUX_TYPE encMux=portMUX_INITIALIZER_UNLOCKED;
volatile int32_t ticks=0;
volatile uint8_t prevAB=0;
DRAM_ATTR const int8_t quad[16]={0,-1,1,0,1,0,0,-1,-1,0,0,1,0,1,-1,0};
void IRAM_ATTR encoderISR() {
  portENTER_CRITICAL_ISR(&encMux);
  uint8_t ab=(digitalRead(ENC_A)<<1)|digitalRead(ENC_B);
  ticks+=quad[(prevAB<<2)|ab]; prevAB=ab;
  portEXIT_CRITICAL_ISR(&encMux);
}
int takeTurns() {
  static int32_t rem=0;
  portENTER_CRITICAL(&encMux);
  int32_t delta=ticks; ticks=0;
  portEXIT_CRITICAL(&encMux);
  rem+=delta;
  int n=rem/DETENT; rem-=n*DETENT;
  return constrain(n,-12,12);
}
// Debounced edges. Media buttons fire on press; the encoder distinguishes holds.
struct Input {
  int pin;
  bool raw,stable,longSent=false;
  uint32_t changed=0,downAt=0;
  Input(int p,bool initial=HIGH):pin(p),raw(initial),stable(initial) {}
  int poll(uint32_t now,bool highActive=false) {
    bool v=digitalRead(pin);
    if(v!=raw) { raw=v; changed=now; }
    int event=0;
    if(raw!=stable && ageOver(now,changed,25)) {
      stable=raw;
      bool down=highActive ? stable : !stable;
      if(down) { downAt=now; longSent=false; event=1; }
      else if(!longSent) event=2;
    }
    bool down=highActive ? stable : !stable;
    if(down && !longSent && ageOver(now,downAt,800)) {
      longSent=true; event=3;
    }
    return event;
  }
};
Input backKey(BTN_BACK), playKey(BTN_PLAY), nextKey(BTN_NEXT), knobKey(ENC_SW), touchKey(TOUCH,LOW);

void turns(int n) {
  if(!n) return;
  haptic(0,false);
  if(page==SETTINGS_PAGE && action==NONE) {
    if(editing) changeSetting(n);
    else { selected=(selected+n%ITEM_COUNT+ITEM_COUNT)%ITEM_COUNT; redraw=true; }
    return;
  }
  for(int i=0;i<abs(n);i++) sendKey(n>0?CONSUMER_CONTROL_VOLUME_INCREMENT:CONSUMER_CONTROL_VOLUME_DECREMENT);
  // Immediate visual estimate; V: from Windows corrects it.
  volume=constrain(volume+n*2,0,100);
  showAction(VOLUME_ACTION,n>0?1:-1);
}
void inputs(uint32_t now) {
  int b=backKey.poll(now), p=playKey.poll(now), n=nextKey.poll(now);
  int k=knobKey.poll(now), t=touchKey.poll(now,true);
  if(t==1) haptic(0,false);
  if(t==3) {
    if(page==SETTINGS_PAGE) { savePrefs(); page=returnPage; editing=false; }
    night=!night; action=NONE; revealing=false; redraw=true; haptic(5,false);
  } else if(t==2) {
    if(night) { night=false; startReveal(); }
    else if(page==SETTINGS_PAGE) exitSettings();
    else if(action!=NONE) finishAction();
    else setPage(page==CLOCK_PAGE?MEDIA_PAGE:CLOCK_PAGE);
  }
  if(k==3) {
    if(page==SETTINGS_PAGE) exitSettings();
    else openSettings();
    return;
  }
  // Dedicated media buttons always take priority, even over settings.
  if(page==SETTINGS_PAGE && action==NONE && k==2) { selectSetting(); k=0; }
  // These actions always interrupt an existing animation or settings view.
  if(b==1) {
    sendKey(CONSUMER_CONTROL_SCAN_PREVIOUS); haptic(2,false); showAction(PREVIOUS,-1);
  }
  if(p==1) {
    sendKey(CONSUMER_CONTROL_PLAY_PAUSE); haptic(3,false);
    if(havePlaying) playing=!playing;
    showAction(TOGGLE_PLAY,0);
  }
  if(n==1) {
    sendKey(CONSUMER_CONTROL_SCAN_NEXT); haptic(3,false); showAction(NEXT_TRACK,1);
  }
  if(k==2) {
    sendKey(CONSUMER_CONTROL_MUTE); haptic(5,false);
    muted=!muted; showAction(MUTE_ACTION,0);
  }
}

// DS3231 hours can be stored in either 12h or 24h BCD format.
int decodeBCD(uint8_t v) {
  if((v&15)>9 || (v>>4)>9) return -1;
  return (v>>4)*10+(v&15);
}
void refreshClock() {
  bool wasValid=clockValid;
  uint32_t oldMinute=clockCache.unixtime()/60;
  uint32_t oldSecond=clockCache.unixtime();
  clockValid=false;
  if(hasRTC && !clockNeedsSync) {
    Wire.beginTransmission(0x68);
    Wire.write((uint8_t)0);
    if(Wire.endTransmission(false)==0 && Wire.requestFrom((uint8_t)0x68,(uint8_t)7)==7) {
      uint8_t rs=Wire.read(), rm=Wire.read(), rh=Wire.read();
      Wire.read(); // weekday is calculated from the date
      uint8_t rd=Wire.read(), rmo=Wire.read(), ry=Wire.read();
      int s=decodeBCD(rs&0x7F), m=decodeBCD(rm&0x7F);
      int h=decodeBCD(rh&((rh&0x40)?0x1F:0x3F));
      if(rh&0x40) {
        if(h<1 || h>12) h=-1;
        else h=(h%12)+((rh&0x20)?12:0);
      }
      int d=decodeBCD(rd&0x3F), mo=decodeBCD(rmo&0x1F), y=decodeBCD(ry);
      if(s>=0 && s<60 && m>=0 && m<60 && h>=0 && h<24 &&
         d>=1 && d<=31 && mo>=1 && mo<=12 && y>=0 && !(rmo&0x80)) {
        DateTime candidate(2000+y,mo,d,h,m,s);
        if(candidate.isValid()) { clockCache=candidate; clockValid=true; }
      }
    }
  }
  if(clockValid && page==CLOCK_PAGE && oldSecond!=clockCache.unixtime()) redraw=true;
  if(wasValid!=clockValid || (clockValid && oldMinute!=clockCache.unixtime()/60)) {
    redraw=true;
    if(page==CLOCK_PAGE && action==NONE && !night) startReveal();
  }
}

// Wire protocol: V/M/A/P, optional Q (0..1000), S (0/1), T (local RTC sync).
void parseLine(char* s) {
  lastRx=millis();
  if(strcmp(s,"?")==0) {
    Serial.printf("OK:rev9 rtc=%d clock=%d haptics=%d\n",hasRTC,clockValid,hasHaptics);
    return;
  }
  if(strlen(s)<3 || s[1]!=':') return;
  char* v=s+2;
  if(s[0]=='A') {
    size_t j=0;
    for(size_t i=0;v[i] && j<sizeof(appName)-1;i++)
      if((uint8_t)v[i]>=32 && (uint8_t)v[i]<=126) appName[j++]=toupper((unsigned char)v[i]);
    appName[j]=0; if(!j) strcpy(appName,"AUDIO");
    redraw=true; return;
  }
  if(s[0]=='T') {
    int y,m,d,h,mi,se;
    if(hasRTC && sscanf(v,"%d,%d,%d,%d,%d,%d",&y,&m,&d,&h,&mi,&se)==6 &&
       y>=2000 && y<=2099 && m>=1 && m<=12 && d>=1 && d<=31 &&
       h>=0 && h<24 && mi>=0 && mi<60 && se>=0 && se<60) {
      DateTime dt(y,m,d,h,mi,se);
      if(dt.isValid()) {
        rtc.adjust(dt); clockNeedsSync=false; refreshClock(); redraw=true;
      }
    }
    return;
  }
  char* end=nullptr;
  long val=strtol(v,&end,10);
  if(end==v || *end) return;
  switch(s[0]) {
    case 'V': volume=constrain(val,0L,100L); haveVolume=true; break;
    case 'M': muted=val!=0; break;
    case 'S': playing=val!=0; havePlaying=true; break;
    case 'P': case 'Q':
      rawPeak=constrain(val,0L,s[0]=='Q'?1000L:100L)/(s[0]=='Q'?1000.0f:100.0f);
      peakAt=millis(); havePeak=true; break;
    default: return;
  }
  if(s[0]!='P' && s[0]!='Q') redraw=true;
}
void serialInput() {
  static char buf[80];
  static size_t len=0;
  static bool overflow=false;
  for(int i=0;i<160 && Serial.available();i++) {
    char c=Serial.read();
    if(c=='\n') {
      if(!overflow) { buf[len]=0; parseLine(buf); }
      len=0; overflow=false;
    } else if(c!='\r' && !overflow) {
      if(len<sizeof(buf)-1) buf[len++]=c;
      else overflow=true;
    }
  }
}

CRGB paletteColor(float t) {
  t=constrain(t,0.0f,1.0f);
  if(palette==6) { CRGB c; hsv2rgb_rainbow(CHSV(uint8_t(t*220),255,255),c); return c; }
  const CRGB lo[]={CRGB(0,170,255),CRGB(80,25,255),CRGB(255,45,0),
                   CRGB(0,220,100),CRGB(70,190,255),CRGB(255,80,0)};
  const CRGB hi[]={CRGB(170,0,255),CRGB(255,0,130),CRGB(255,200,0),
                   CRGB(150,255,20),CRGB(220,255,255),CRGB(255,0,100)};
  return blend(lo[palette],hi[palette],uint8_t(t*255));
}
int ledIndex(int i) { return (i+LED_OFFSET+LED_COUNT)%LED_COUNT; }
void updateMeter(uint32_t now,float dt) {
  float input=havePeak && !ageOver(now,peakAt,650) ? rawPeak : 0;
  // Logarithmic scale: -60 dBFS to 0 dBFS, with immediate attack.
  float amplitude=constrain(input*gainValues[sensitivity],0.0f,1.0f);
  float target=amplitude>0.001f ? constrain((20.0f*log10f(amplitude)+60.0f)/60.0f,0.0f,1.0f) : 0;
  const float release[]={0.55f,0.32f,0.16f};
  if(target>=meter) meter=target;
  else meter=target+(meter-target)*expf(-dt/release[decay]);
  if(meter<0.008f) meter=0;
  if(meter>=holdPeak) { holdPeak=meter; holdAt=now; }
  else if(ageOver(now,holdAt,650)) holdPeak=fmaxf(meter,holdPeak-0.65f*dt);
}
void renderRing(uint32_t now,float dt) {
  float ease=1.0f-expf(-dt*13.0f);
  ringVolume+=(volume-ringVolume)*ease;
  ringAudio+=(meter-ringAudio)*ease;
  ringGlow+=((night?0.0f:1.0f)-ringGlow)*ease;
  fill_solid(leds,LED_COUNT,CRGB::Black);
  constexpr int active=LED_COUNT-EXCLUDED;
  float level=ringMode==0 ? ringVolume/100 : (ringMode==1 ? ringAudio : 1.0f);
  if(muted && ringMode==0) level=1;
  float pulse=pulseLevel(now);
  for(int i=0;i<active;i++) {
    float f=ringMode==2 ? 1.0f : constrain(level*active-i,0.0f,1.0f);
    float huePos=ringMode==2 ? fmodf(now/9000.0f+i/float(active),1.0f) : i/float(active-1);
    CRGB c=paletteColor(huePos);
    if(muted && ringMode==0) c=CRGB(255,65,0);
    if(ringMode==3) f=0;
    if(pulse>0) {
      if(ringAction==MUTE_ACTION) c=CRGB(255,65,0);
      else {
        float shift=(direction<0 ? -0.12f : 0.12f)*pulse;
        float shifted=constrain(huePos+shift,0.0f,1.0f);
        c=blend(c,paletteColor(shifted),uint8_t(pulse*180));
      }
      f=fmaxf(f,pulse*0.22f);
    }
    float gain=0.72f+0.28f*pulse;
    c.nscale8_video(uint8_t(constrain(f*ringGlow*gain,0.0f,1.0f)*255));
    leds[ledIndex(i+EXCLUDED)]=c;
  }
  FastLED.setBrightness(brightness); FastLED.show();
}

void centerText(int y,const char* s) { oled.drawStr((128-oled.getStrWidth(s))/2,y,s); }

// Center the pixels actually drawn, including the font's side bearings.
// The SSD1309 full buffer is 128 columns by 8 pages. With R2 rotation,
// centering in buffer coordinates also centers the on-screen image.
void centerClockInk() {
  uint8_t* buf=oled.getBufferPtr();
  int left=128, right=-1;
  for(int x=0;x<128;x++) {
    for(int p=0;p<8;p++) {
      if(buf[p*128+x]) { left=min(left,x); right=max(right,x); break; }
    }
  }
  if(right<left) return;
  int shift=(128-(right-left+1))/2-left;
  if(!shift) return;
  for(int p=0;p<8;p++) {
    uint8_t* row=buf+p*128;
    if(shift>0) {
      memmove(row+shift,row,128-shift);
      memset(row,0,shift);
    } else {
      int n=-shift;
      memmove(row,row+n,128-n);
      memset(row+128-n,0,n);
    }
  }
}
void drawClock() {
  char timeStr[12]="--:--", dateStr[32]="Sync clock";
  if(clockValid) {
    DateTime d=clockCache;
    int h=d.hour();
    if(!clock24) { h%=12; if(!h) h=12; }
    snprintf(timeStr,sizeof(timeStr),"%02d:%02d",h,d.minute());
    const char* days[]={"Sun","Mon","Tue","Wed","Thu","Fri","Sat"};
    const char* months[]={"Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"};
    snprintf(dateStr,sizeof(dateStr),"%s %s %d %d",days[d.dayOfTheWeek()],months[d.month()-1],
             d.day(),d.year());
    if(!clock24) strncat(dateStr,d.hour()<12?" AM":" PM",sizeof(dateStr)-strlen(dateStr)-1);
  }
  if(!clockValid) {
    oled.setFont(u8g2_font_logisoso24_tr); centerText(38,"--:--");
  } else {
    oled.setFont(u8g2_font_logisoso38_tn);
    if(oled.getStrWidth("00")*2+10>128) oled.setFont(u8g2_font_logisoso32_tn);
    // Use equal digit cells so the colon and minute positions stay stable.
    int cell=0;
    for(char c='0';c<='9';c++) {
      char digit[2]={c,0};
      cell=max(cell,(int)oled.getStrWidth(digit));
    }
    int x=(128-4*cell-10)/2;
    for(int i=0;i<4;i++) {
      if(i==2) {
        oled.drawRBox(x+3,20,4,5,2); oled.drawRBox(x+3,36,4,5,2);
        x+=10;
      }
      char digit[2]={timeStr[i<2?i:i+1],0};
      int w=oled.getStrWidth(digit);
      oled.drawStr(x+(cell-w)/2,46,digit);
      x+=cell;
    }
  }
  // Center the time and date independently, then combine the two layers.
  centerClockInk();
  static uint8_t timeLayer[1024];
  memcpy(timeLayer,oled.getBufferPtr(),sizeof(timeLayer));
  oled.clearBuffer();
  oled.setFont(u8g2_font_6x10_tr); centerText(62,dateStr);
  centerClockInk();
  uint8_t* buf=oled.getBufferPtr();
  for(size_t i=0;i<sizeof(timeLayer);i++) buf[i]|=timeLayer[i];
  // Seconds line along the top, dot top right when the PC is connected.
  if(clockValid) oled.drawHLine(0,0,clockCache.second()*120/59);
  if(linked()) oled.drawBox(125,0,3,3);
}
void drawMeter(int x,int y,int w,int h) {
  constexpr int segments=30;
  float filled=meter*segments;
  for(int i=0;i<segments;i++) {
    int left=x+(i*w)/segments, right=x+((i+1)*w)/segments;
    int width=max(1,right-left-1);
    float part=constrain(filled-i,0.0f,1.0f);
    // A restrained baseline keeps the scale visible during silence.
    int barH=part>0 ? max(1,(int)ceilf(h*part)) : 1;
    oled.drawBox(left,y+h-barH,width,barH);
  }
  int mark=constrain(int(holdPeak*(w-2)),0,w-2);
  if(holdPeak>0.01f) {
    // Peak hold sits inside the meter, separated from the filled bars.
    if(mark>0) {
      oled.setDrawColor(0); oled.drawVLine(x+mark-1,y,h); oled.setDrawColor(1);
    }
    oled.drawVLine(x+mark,y,h);
  }
}
void drawReactiveWave(int x,int y,int w,uint32_t now) {
  // Amplitude follows the measured level. Phase moves continuously.
  float amplitude=4.5f*meter;
  float phase=fmodf(now*0.006f,6.2831853f);
  int lastY=y;
  for(int i=0;i<w;i++) {
    float envelope=sinf(3.1415926f*i/(w-1));
    int yy=y+(int)roundf(amplitude*envelope*sinf(phase+i*0.36f));
    if(i) oled.drawLine(x+i-1,lastY,x+i,yy);
    else oled.drawPixel(x,yy);
    lastY=yy;
  }
}
void drawVolumeGauge(int x,int y,int w,int h,bool showFill) {
  oled.drawRFrame(x,y,w,h,3);
  int fill=constrain((int)roundf(uiVolume*(w-6)/100.0f),0,w-6);
  if(showFill && fill>0) oled.drawBox(x+3,y+(h-3)/2,fill,3);
}
void drawMedia() {
  oled.setFont(u8g2_font_6x10_tr);
  const char* flash="";
  if(flashAction==PREVIOUS) flash="PREV";
  if(flashAction==NEXT_TRACK) flash="NEXT";
  if(flashAction==TOGGLE_PLAY) flash="PLAY / PAUSE";
  if(flashAction==MUTE_ACTION) flash="UNMUTED";
  int flashWidth=*flash ? oled.getStrWidth(flash)+8 : 0;
  char name[17]; snprintf(name,sizeof(name),"%.16s",appName);
  while(strlen(name)>0 && oled.getStrWidth(name)>((flashWidth ? 116-flashWidth : 70))) {
    name[strlen(name)-1]=0;
  }
  oled.drawStr(4,11,name);
  if(*flash) {
    int w=oled.getStrWidth(flash)+8;
    oled.drawRBox(124-w,1,w,13,3); oled.setDrawColor(0);
    oled.drawStr(128-w,11,flash); oled.setDrawColor(1);
  } else if(havePeak && !ageOver(millis(),peakAt,650)) {
    drawReactiveWave(83,7,41,millis());
  }
  oled.drawHLine(0,15,128);
  char v[12];
  if(muted) strcpy(v,"MUTE");
  else snprintf(v,sizeof(v),"%d%%",volume);
  oled.setFont(u8g2_font_logisoso22_tr);
  oled.drawStr(4,40,v);
  oled.setFont(u8g2_font_6x10_tr);
  const char* state=!linked() ? "NO PC" :
    ((!havePeak || ageOver(millis(),peakAt,650) || meter==0) ? "IDLE" : "LIVE");
  oled.drawStr(124-oled.getStrWidth(state),30,state);
  drawVolumeGauge(4,44,120,7,!muted);
  drawMeter(4,54,120,10);
}
void drawSettings() {
  oled.setFont(u8g2_font_6x10_tr);
  oled.drawStr(0,9,"SETTINGS");
  char position[14];
  snprintf(position,sizeof(position),editing?"EDIT %d/%d":"%d/%d",selected+1,ITEM_COUNT);
  oled.drawStr(128-oled.getStrWidth(position),9,position);
  oled.drawHLine(0,12,128);
  int first=constrain(selected-1,0,ITEM_COUNT-4);
  for(int row=0;row<4;row++) {
    int i=first+row, y=14+row*12;
    if(i==selected) { oled.drawRBox(0,y,128,12,2); oled.setDrawColor(0); }
    oled.drawStr(3,y+9,names[i]);
    const char* value="";
    char num[10];
    switch(i) {
      case 0: snprintf(num,sizeof(num),"%d",brightness); value=num; break;
      case 1: value=palettes[palette]; break;
      case 2: value=modes[ringMode]; break;
      case 3: value=hapticOn?"ON":"OFF"; break;
      case 4: value=feels[hapticFeel]; break;
      case 5: value="PLAY"; break;
      case 6: value=gains[sensitivity]; break;
      case 7: value=decays[decay]; break;
      case 8: value=clock24?"ON":"OFF"; break;
      case 9: value=""; break;
    }
    oled.drawStr(124-oled.getStrWidth(value),y+9,value);
    oled.setDrawColor(1);
  }
}
void drawAction(uint32_t now) {
  uint32_t age=now-actionAt;
  float t=constrain(age/180.0f,0.0f,1.0f);
  float scale=0.78f+0.22f*(1.0f-(1.0f-t)*(1.0f-t));
  oled.setFont(u8g2_font_6x10_tr);
  const char* label="";
  if(action==VOLUME_ACTION) {
    char v[12]; snprintf(v,sizeof(v),"%d%%",volume);
    oled.drawStr(8,16,"VOLUME");
    oled.setFont(u8g2_font_logisoso24_tr);
    oled.drawStr(8,43,v);
    drawVolumeGauge(8,50,112,10,true);
    return;
  } else if(action==PREVIOUS || action==NEXT_TRACK) {
    label=action==PREVIOUS?"PREVIOUS":"NEXT";
    int dx=int((1-t)*5)*(action==PREVIOUS?1:-1);
    int x=44+dx;
    if(action==NEXT_TRACK) {
      oled.drawTriangle(x,11,x,43,x+18,27);
      oled.drawTriangle(x+17,11,x+17,43,x+35,27);
      oled.drawRBox(x+36,11,4,32,2);
    } else {
      oled.drawTriangle(x+40,11,x+40,43,x+22,27);
      oled.drawTriangle(x+23,11,x+23,43,x+5,27);
      oled.drawRBox(x,11,4,32,2);
    }
  } else if(action==TOGGLE_PLAY) {
    label=havePlaying?(playing?"PLAY":"PAUSE"):"PLAY / PAUSE";
    int halfH=max(2,int(17*scale)), top=26-halfH, bottom=26+halfH;
    if(havePlaying && playing) oled.drawTriangle(52,top,52,bottom,52+int(27*scale),26);
    else if(havePlaying) {
      oled.drawBox(52,top,max(2,int(8*scale)),2*halfH);
      oled.drawBox(67,top,max(2,int(8*scale)),2*halfH);
    } else {
      oled.drawTriangle(43,top,43,bottom,43+int(19*scale),26);
      oled.drawBox(69,top,max(2,int(5*scale)),2*halfH);
      oled.drawBox(79,top,max(2,int(5*scale)),2*halfH);
    }
  } else if(action==MUTE_ACTION) {
    label=muted?"MUTED":"UNMUTE";
    oled.drawBox(43,20,10,13);
    oled.drawTriangle(53,20,64,10,64,43); oled.drawTriangle(53,20,53,33,64,43);
    if(muted) { oled.drawLine(72,19,85,34); oled.drawLine(85,19,72,34); }
    else { oled.drawCircle(66,26,12,U8G2_DRAW_UPPER_RIGHT|U8G2_DRAW_LOWER_RIGHT); }
  }
  oled.setFont(u8g2_font_6x10_tr);
  centerText(61,label);
}
// Ordered 4x4 reveal on page changes only. Actions bypass this immediately.
void applyReveal(uint32_t now) {
  if(!revealing) return;
  uint32_t duration=REVEAL_MS;
  if(!duration || ageOver(now,revealAt,duration)) { revealing=false; return; }
  static const uint8_t bayer[4][4]={{0,8,2,10},{12,4,14,6},{3,11,1,9},{15,7,13,5}};
  int threshold=int((now-revealAt)*16/duration);
  uint8_t* buf=oled.getBufferPtr();
  for(int x=0;x<128;x++) for(int y=0;y<64;y++)
    if(bayer[y&3][x&3]>=threshold) buf[(y>>3)*128+x]&=~(1<<(y&7));
}
void renderScreen(uint32_t now) {
  oled.clearBuffer(); oled.setDrawColor(1);
  if(!night) {
    if(action!=NONE) drawAction(now);
    else if(page==CLOCK_PAGE) drawClock();
    else if(page==MEDIA_PAGE) drawMedia();
    else drawSettings();
    if(action==NONE) applyReveal(now);
  }
  oled.sendBuffer();
}
void setup() {
  Serial.begin(115200);
  pinMode(ENC_A,INPUT_PULLUP); pinMode(ENC_B,INPUT_PULLUP); pinMode(ENC_SW,INPUT_PULLUP);
  pinMode(BTN_BACK,INPUT_PULLUP); pinMode(BTN_PLAY,INPUT_PULLUP); pinMode(BTN_NEXT,INPUT_PULLUP);
  pinMode(TOUCH,INPUT_PULLDOWN);
  prevAB=(digitalRead(ENC_A)<<1)|digitalRead(ENC_B);
  attachInterrupt(digitalPinToInterrupt(ENC_A),encoderISR,CHANGE);
  attachInterrupt(digitalPinToInterrupt(ENC_B),encoderISR,CHANGE);
  media.begin(); USB.begin();
  loadPrefs();
  FastLED.addLeds<WS2812B,LED_PIN,GRB>(leds,LED_COUNT);
  Wire.begin(SDA_PIN,SCL_PIN); Wire.setClock(400000); Wire.setTimeOut(20);
  oled.setBusClock(400000);
  oled.begin();
  hasRTC=rtc.begin();
  clockNeedsSync=!hasRTC || rtc.lostPower();
  refreshClock();
  hasHaptics=drv.begin();
  if(hasHaptics) {
    drv.selectLibrary(6); drv.useLRA(); drv.setMode(DRV2605_MODE_INTTRIG);
    drv.stop();
  }
  Serial.println(hasHaptics?"MediaDeck rev9 ready":"MediaDeck rev9: DRV2605L missing");
  renderScreen(millis());
}
void loop() {
  uint32_t now=millis();
  serialInput();
  turns(takeTurns());
  inputs(now);
  now=millis();
  if(action!=NONE && ageOver(now,actionAt,ACTION_MS)) finishAction();
  if(flashAction!=NONE && ageOver(now,flashAt,FLASH_MS)) { flashAction=NONE; redraw=true; }
  static uint32_t lastRtcPoll=0;
  if(hasRTC && ageOver(now,lastRtcPoll,1000)) {
    lastRtcPoll=now; refreshClock();
    now=millis();
  }
  if(ageOver(now,lastFrame,20)) {
    float dt=constrain(uint32_t(now-lastFrame),1UL,100UL)/1000.0f;
    lastFrame=now;
    // One continuous position for both volume gauges, including rapid turns.
    uiVolume+=(volume-uiVolume)*(1.0f-expf(-dt*16.0f));
    updateMeter(now,dt); renderRing(now,dt);
  }
  bool animated=action!=NONE || revealing;
  bool live=page==MEDIA_PAGE && !night && action==NONE;
  if(ageOver(now,lastScreen,40) && (redraw || animated || live)) {
    renderScreen(now); lastScreen=now; redraw=false;
  }
  delay(1);
}

