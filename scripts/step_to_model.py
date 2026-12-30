# Offline: STEP -> d.json (copy to assets/shell-model.json). Needs cadquery-ocp.
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString
from OCP.XCAFDoc import XCAFDoc_DocumentTool
from OCP.TDF import TDF_Label
try:
    from OCP.TDF import TDF_LabelSequence
except ImportError:
    from OCP.collections import Sequence_TDF_Label as TDF_LabelSequence
from OCP.TDataStd import TDataStd_Name
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
d=TDocStd_Document(TCollection_ExtendedString('x'));r=STEPCAFControl_Reader();r.SetNameMode(True)
r.ReadFile('/mnt/user-data/uploads/7G_Thin_-_DISPLAY.step');r.Transfer(d)
T=XCAFDoc_DocumentTool.ShapeTool_s(d.Main())
def name(l):
    a=TDataStd_Name()
    return a.Get().ToExtString() if l.FindAttribute(TDataStd_Name.GetID_s(),a) else '?'
def box(s):
    b=Bnd_Box();BRepBndLib.Add_s(s,b);a,z=b.CornerMin(),b.CornerMax();return [round(v,1) for v in (a.X(),a.Y(),a.Z(),z.X(),z.Y(),z.Z())]
free=TDF_LabelSequence();T.GetFreeShapes(free)
def walk(l,depth=0,out=None):
    ref=TDF_Label()
    t=ref if T.GetReferredShape_s(l,ref) else l
    k=TDF_LabelSequence();T.GetComponents_s(t,k)
    print(' '*depth+name(l),'|',name(t),box(T.GetShape_s(l)),k.Length())
    if depth<2:
        for i in range(1,k.Length()+1): walk(k.Value(i),depth+1)
import numpy as np,time,base64,json,gzip
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRep import BRep_Tool
from OCP.BRepLib import BRepLib,BRepLib_ToolTriangulatedShape
from OCP.TopExp import TopExp
from OCP.TopAbs import TopAbs_FACE,TopAbs_EDGE,TopAbs_REVERSED
from OCP.TopoDS import TopoDS
from OCP.TopLoc import TopLoc_Location
from OCP.BRepAdaptor import BRepAdaptor_Curve,BRepAdaptor_Surface
from OCP.GCPnts import GCPnts_TangentialDeflection
from OCP.GeomAbs import GeomAbs_Plane,GeomAbs_C0
try: from OCP.collections import IndexedDataMap_TopoDS_Shape_List_TopoDS_Shape_TopTools_ShapeMapHasher as EMap
except ImportError: from OCP.TopTools import TopTools_IndexedDataMapOfShapeListOfShape as EMap
S=T.GetShape_s(free.Value(1));BRepMesh_IncrementalMesh(S,0.08,False,0.35,True);BRepLib.EncodeRegularity_s(S)
def view(p):return (p[0],p[2],-p[1])
V=[];N=[];I=[];curved=[];base=0
ex=TopExp_Explorer(S,TopAbs_FACE)
while ex.More():
    f=TopoDS.Face(ex.Current());L=TopLoc_Location();t=BRep_Tool.Triangulation_s(f,L)
    if t is not None:
        BRepLib_ToolTriangulatedShape.ComputeNormals_s(f,t);tr=L.Transformation();rev=f.Orientation()==TopAbs_REVERSED
        for i in range(1,t.NbNodes()+1):
            p=t.Node(i).Transformed(tr);n=t.Normal(i).Transformed(tr);s=-1 if rev else 1
            V.append(view((p.X(),p.Y(),p.Z())));N.append(view((s*n.X(),s*n.Y(),s*n.Z())))
        c=BRepAdaptor_Surface(f).GetType()!=GeomAbs_Plane
        for i in range(1,t.NbTriangles()+1):
            a,b,d=t.Triangle(i).Get()
            if rev:b,d=d,b
            I.append((base+a-1,base+b-1,base+d-1));curved.append(c)
        base+=t.NbNodes()
    ex.Next()
m=EMap();TopExp.MapShapesAndAncestors_s(S,TopAbs_EDGE,TopAbs_FACE,m)
hard=[];soft=[]
for k in range(1,m.Size()+1):
    e=TopoDS.Edge(m.FindKey(k))
    if BRep_Tool.Degenerated_s(e):continue
    fs=[TopoDS.Face(x) for x in m.FindFromIndex(k)]
    smooth=False
    if len(fs)==2:
        if fs[0].IsSame(fs[1]):continue
        smooth=BRep_Tool.HasContinuity_s(e,fs[0],fs[1]) and BRep_Tool.Continuity_s(e,fs[0],fs[1])!=GeomAbs_C0
    elif fs and BRep_Tool.IsClosed_s(e,fs[0]):continue
    c=BRepAdaptor_Curve(e);d=GCPnts_TangentialDeflection(c,0.12,0.02)
    q=[view((p.X(),p.Y(),p.Z())) for p in (d.Value(i) for i in range(1,d.NbPoints()+1))]
    out=soft if smooth else hard
    for a,b in zip(q,q[1:]):out+= [a,b]
V=np.array(V);mid=(V.max(0)+V.min(0))/2;sc=3/(V.max(0)-V.min(0)).max()
def pack(a,t):return base64.b64encode(gzip.compress(np.asarray(a).astype(t).tobytes(),9)).decode()
q=lambda a:np.round((np.array(a)-mid)*sc*20000)
I=np.array(I);cur=np.array(curved)
D={'V':pack(q(V),'<i2'),'N':pack(np.round(np.array(N)*127),'i1'),'I':pack(I,'<u4'),'C':pack(I[cur],'<u4'),'H':pack(q(hard),'<i2'),'S':pack(q(soft),'<i2')}
json.dump(D,open('d.json','w'))
print('tris',len(I),'curved',cur.sum(),'edgeSegs',len(hard)//2,len(soft)//2,{k:len(v)//1024 for k,v in D.items()})
