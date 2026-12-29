"""MediaDeck rev13 Windows bridge. Use --help for diagnostics."""
import argparse
import logging
import math
import sys
import time


def serial_modules():
    try:
        import serial
        from serial.tools import list_ports
        return serial, list_ports
    except ImportError as exc:
        raise SystemExit("Missing pyserial. Run: py -m pip install pyserial") from exc


def choose_port(requested, list_ports):
    if requested:
        return requested
    ports = list(list_ports.comports())
    esp = [p for p in ports if p.vid == 0x303A or "espressif" in (p.manufacturer or "").lower()]
    candidates = esp
    if not candidates:
        found = ", ".join(f"{p.device} ({p.description})" for p in ports) or "none"
        raise RuntimeError(f"No ESP32 port found (ports seen: {found}). Use --port to force one.")
    if len(candidates) == 1:
        return candidates[0].device
    for i, p in enumerate(candidates, 1):
        print(f"{i}. {p.device}  {p.description}")
    if sys.stdin is None:  # pythonw / Task Scheduler
        return candidates[0].device
    if not sys.stdin.isatty():
        raise SystemExit("Multiple ports found. Specify one with --port COM10.")
    try:
        index = int(input("Select the ESP32 CDC port number: ")) - 1
        if not 0 <= index < len(candidates):
            raise ValueError
    except (ValueError, EOFError):
        raise SystemExit("Invalid selection. Use --port COM10.") from None
    return candidates[index].device


class WindowsAudio:
    def __init__(self):
        try:
            import pythoncom
            from pycaw.pycaw import AudioUtilities, IAudioMeterInformation
        except ImportError as exc:
            raise SystemExit(
                "Missing Windows audio packages. Run: "
                "py -m pip install pycaw comtypes pywin32"
            ) from exc
        self.com = pythoncom
        self.util = AudioUtilities
        self.meter_type = IAudioMeterInformation
        self.endpoint = None
        self.sessions = []
        self.next_device = self.next_sessions = 0.0
        self.session_ok = False
        self.com.CoInitialize()

    def close(self):
        self.sessions = []
        self.endpoint = None
        self.com.CoUninitialize()

    def read(self, now):
        volume = mute = peak = None
        source = "UNAVAILABLE"
        if now >= self.next_device:
            self.next_device = now + 2
            try:
                device = self.util.GetSpeakers()
                if hasattr(device, "EndpointVolume"):
                    self.endpoint = device.EndpointVolume
                else:
                    from ctypes import cast, POINTER
                    from comtypes import CLSCTX_ALL
                    from pycaw.pycaw import IAudioEndpointVolume
                    interface = device.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
                    self.endpoint = cast(interface, POINTER(IAudioEndpointVolume))
            except Exception as exc:
                self.endpoint = None
                logging.warning("Default audio device: %s", exc)
        if self.endpoint is not None:
            try:
                volume = round(self.endpoint.GetMasterVolumeLevelScalar() * 100)
                mute = int(bool(self.endpoint.GetMute()))
            except Exception:
                self.endpoint = None

        if now >= self.next_sessions:
            self.next_sessions = now + 0.75
            try:
                sessions = []
                for session in self.util.GetAllSessions():
                    try:
                        process = session.Process
                        name = process.name().rsplit(".", 1)[0].upper() if process else "SYSTEM"
                    except Exception:
                        name = "AUDIO"
                    try:
                        meter = session._ctl.QueryInterface(self.meter_type)
                        sessions.append((name, meter))
                    except Exception:
                        continue
                self.sessions = sessions
                self.session_ok = True
            except Exception as exc:
                self.sessions = []
                self.session_ok = False
                logging.warning("Audio sessions: %s", exc)

        best = 0.0
        valid = 0
        name = "SILENT"
        for label, meter in self.sessions:
            try:
                value = float(meter.GetPeakValue())
                valid += 1
                if value > best:
                    best, name = value, label
            except Exception:
                continue
        if self.session_ok and (valid or not self.sessions):
            peak = min(1000, max(0, round(best * 1000)))
            source = name if peak else "SILENT"
        self.com.PumpWaitingMessages()
        return volume, mute, peak, source


def ascii_name(name):
    return "".join(c for c in name if 32 <= ord(c) <= 126)[:31] or "AUDIO"


def sync_time():
    t = time.localtime()
    return f"T:{t.tm_year},{t.tm_mon},{t.tm_mday},{t.tm_hour},{t.tm_min},{t.tm_sec}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", help="COM port, e.g. COM10; default selects automatically")
    parser.add_argument("--list-ports", action="store_true")
    parser.add_argument("--test", action="store_true", help="Send simulated audio without Windows audio packages")
    parser.add_argument("--audio-test", action="store_true", help="Print Windows audio readings without opening a COM port")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", datefmt="%H:%M:%S")
    serial = ports = None
    if not args.audio_test:
        serial, ports = serial_modules()
        if args.list_ports:
            for p in ports.comports():
                print(f"{p.device}: {p.description} [{p.manufacturer or 'unknown'}]")
            return
    audio = None if args.test else WindowsAudio()
    link = None
    port = None
    next_open = ready = next_report = next_ping = next_sync = next_state = 0.0
    last_ack = 0.0
    last_state = None
    rx = b""
    started = time.monotonic()
    try:
        while True:
            now = time.monotonic()
            if args.test:
                volume, mute, peak, source = 55, 0, round((0.5 + 0.5 * math.sin((now-started)*3))*850), "TEST SIGNAL"
            else:
                volume, mute, peak, source = audio.read(now)

            if args.audio_test:
                if now >= next_report:
                    print(f"volume={volume} mute={mute} peak={peak} source={source}", flush=True)
                    next_report = now + 1
                time.sleep(0.025)
                continue

            if link is None and now >= next_open:
                next_open = now + 3
                try:
                    # Re-enumerate on every reconnect. Windows can assign a
                    # different COM number after flashing or reconnecting.
                    port = choose_port(args.port, ports)
                    logging.info("Opening %s; close Arduino Serial Monitor first.", port)
                    link = serial.Serial(port=None, baudrate=115200, timeout=0, write_timeout=0.3)
                    link.dtr = True
                    link.rts = False
                    link.port = port
                    link.open()
                    ready = time.monotonic() + 1.5
                    next_sync = next_ping = next_state = 0
                    last_state = None
                    last_ack = 0
                    rx = b""
                    logging.info("Port opened; waiting for board")
                except (OSError, serial.SerialException, RuntimeError) as exc:
                    if link is not None:
                        link.close()
                    link = None
                    logging.warning("Cannot open %s: %s", port, exc)

            if link is not None and now >= ready:
                try:
                    state = (volume, mute, ascii_name(source))
                    lines = []
                    if state != last_state or now >= next_state:
                        for key, value in zip(("V", "M", "A"), state):
                            if value is not None:
                                lines.append(f"{key}:{value}\n")
                        last_state = state
                        next_state = now + 2
                    if now >= next_sync:
                        lines.append(sync_time())
                        next_sync = now + 3600
                    if peak is not None:
                        lines.append(f"Q:{peak}\n")
                    if now >= next_ping:
                        lines.append("?\n")
                        next_ping = now + 2
                    if lines:
                        link.write("".join(lines).encode("ascii"))
                    if link.in_waiting:
                        rx += link.read(link.in_waiting)
                        while b"\n" in rx:
                            line, rx = rx.split(b"\n", 1)
                            if line.strip().startswith(b"OK:"):
                                last_ack = now
                        rx = rx[-512:]
                    # Stale handle or wrong port: reopen instead of sending forever.
                    if now - max(last_ack, ready) > 8:
                        raise serial.SerialException("no reply from board for 8 s")
                    if now >= next_report:
                        status = "board responding" if last_ack and now-last_ack < 6 else "no reply"
                        logging.info("%s | vol %s mute %s peak %s | %s", status, volume, mute, peak, source)
                        next_report = now + 4
                except (OSError, serial.SerialException) as exc:
                    logging.warning("Serial link lost: %s", exc)
                    link.close()
                    link = None
                    next_open = now + 3
            time.sleep(max(0, 0.025 - (time.monotonic() - now)))
    except KeyboardInterrupt:
        logging.info("Stopped")
    finally:
        if link is not None:
            link.close()
        if audio is not None:
            audio.close()


if __name__ == "__main__":
    main()

