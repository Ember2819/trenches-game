// Offline visibility and bent skylight using the real collision-free render
// meshes. Only the prefiltered light field and small visibility factors ship.
#include <embree4/rtcore.h>
#include <fstream>
#include <iostream>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>
using namespace std;
using u8=uint8_t;
using u32=uint32_t;
struct Point{
  float x=0,y=0,z=0;
  Point operator+(Point b)const{return {x+b.x,y+b.y,z+b.z};}
  Point operator*(float s)const{return {x*s,y*s,z*s};}
  float dot(Point b)const{return x*b.x+y*b.y+z*b.z;}
  Point cross(Point b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  Point unit()const{return *this*(1.f/sqrtf(max(1e-15f,dot(*this))));}
};
struct Vertex{Point pos,normal;};
struct Batch{u32 key,n,idx,mask;vector<Vertex> vertices;vector<u32> faces;};
static vector<Point> hemisphere,softSun;
static RTCScene scene;
inline float cast(Point p, Point d, float length, u32 mask=3){
  RTCRayHit q{};
  q.ray.org_x=p.x;q.ray.org_y=p.y;q.ray.org_z=p.z;
  q.ray.dir_x=d.x;q.ray.dir_y=d.y;q.ray.dir_z=d.z;
  q.ray.tnear=.001f;q.ray.tfar=length;q.ray.mask=mask;
  q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene,&q);
  return q.ray.tfar;
}
inline float access(float h){
  // A short bounce from nearby earth is darker than a far sunlit tree.
  return h>=21?1.f:.15f*h/(h+.44f)+.26f*h/(h+2.6f);
}
u8 encode(float l){return u8(clamp(l*255+.5f,0.f,255.f));}
u8 visibility(Point at,Point n,float bias){
  if(n.dot(n)<.5f)n={0,1,0};
  n=n.unit();
  const auto p=at+n*bias;
  float sum=0,denom=0;
  for(auto d:hemisphere){
    // Include a little skylight round the back of craggy silhouettes.
    const float weight=(n.dot(d)+.11f)*(.71f+.29f*d.y);
    if(weight<=0)continue;
    sum+=weight*access(cast(p,d,21));denom+=weight;
  }
  return encode(sum/max(.0001f,denom));
}
void probe(Point p,u8* rgba){
  float a=0,w=0,s=0;
  Point opening{};
  for(Point d:hemisphere){
    float k=.66f+.34f*d.y;
    float amount=k*access(cast(p,d,21));
    opening=opening+d*amount;
    a+=amount;w+=k;
  }
  // Store the first horizontal moments of the visible sky, not just a
  // direction. Interpolation stays stable when the two banks trade sides.
  opening=opening*(1.f/max(a,.19f*w));
  for(Point d:softSun)if(cast(p,d,30)>=30)s++;
  rgba[0]=encode(a/w);rgba[1]=encode(.5f+.72f*opening.x);rgba[2]=encode(.5f+.72f*opening.z);
  rgba[3]=encode(s/softSun.size());
}
int main(int argc,char** argv){
  ifstream in(argv[1],ios::binary);ofstream out(argv[2],ios::binary);
  in.exceptions(ios::failbit|ios::badbit);out.exceptions(ios::failbit|ios::badbit);
  auto read=[&](auto& n){in.read(reinterpret_cast<char*>(&n),sizeof n);};
  auto write=[&](u32 n){out.write(reinterpret_cast<char*>(&n),4);};
  const int rays=atoi(argv[3]);
  for(int j=0;j<rays;j++){
    float y=(j+.5f)/rays,r=sqrtf(1.f-y*y),a=j*2.39996323f;
    hemisphere.push_back({r*cosf(a),y,r*sinf(a)});
  }
  const Point sun=Point{35,42,29}.unit(),u=sun.cross({0,1,0}).unit(),v=sun.cross(u);
  for(int j=0;j<19;j++){
    float a=j*2.39996323f,r=.157f*sqrtf((j+.5f)/19);
    softSun.push_back((sun+u*(r*cosf(a))+v*(r*sinf(a))).unit());
  }
  RTCDevice dev=rtcNewDevice("threads=3");
  scene=rtcNewScene(dev);
  u32 count;read(count);
  vector<Batch> tiles(count);
  for(auto& b:tiles){
    read(b.key);read(b.n);read(b.idx);read(b.mask);
    b.vertices.resize(b.n);b.faces.resize(b.idx);
    in.read((char*)b.vertices.data(),sizeof(Vertex)*b.n);
    in.read((char*)b.faces.data(),sizeof(u32)*b.idx);
    auto geom=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
    rtcSetSharedGeometryBuffer(geom,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,b.vertices.data(),0,sizeof(Vertex),b.n);
    rtcSetSharedGeometryBuffer(geom,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,b.faces.data(),0,12,b.idx/3);
    rtcSetGeometryMask(geom,b.mask);rtcCommitGeometry(geom);rtcAttachGeometry(scene,geom);rtcReleaseGeometry(geom);
  }
  rtcCommitScene(scene);
  if(rtcGetDeviceError(dev)!=RTC_ERROR_NONE)return 1;
  constexpr int W=128,H=10,R=512;
  write(count);write(W);write(H);write(R);
  cout<<"Sampling "<<W*W*H<<" light probes at "<<rays<<" rays each"<<endl;
  vector<u8> volume(W*W*H*4);
  #pragma omp parallel for schedule(dynamic,96)
  for(int i=0;i<W*W*H;i++){
    Point p{(i%W+.5f)*46.f/W-23,(i/(W*W)+.5f)*.3f,(i/W%W+.5f)*46.f/W-23};
    probe(p,&volume[i*4]);
  }
  out.write((char*)volume.data(),volume.size());
  cout<<"Sampling ground contact"<<endl;
  vector<u8> ground(R*R);
  #pragma omp parallel for schedule(dynamic,128)
  for(int i=0;i<R*R;i++){
    Point p{(i%R+.5f)*46.f/R-23,.5f,(i/R+.5f)*46.f/R-23};
    p.y-=cast(p,{0,-1,0},.7f,1);
    ground[i]=p.y<-.15f?255:visibility(p,{0,1,0},.022f);
  }
  out.write((char*)ground.data(),ground.size());
  cout<<"Sampling terrain, timber and textiles"<<endl;
  for(auto& b:tiles){
    write(b.key);write(b.n);
    vector<u8> weights(b.n);
    #pragma omp parallel for schedule(dynamic,64)
    for(int i=0;i<(int)b.n;i++){
      const auto& v=b.vertices[i];
      weights[i]=b.mask==1?255:visibility(v.pos,v.normal,.0095f);
    }
    out.write((char*)weights.data(),weights.size());
  }
  rtcReleaseScene(scene);rtcReleaseDevice(dev);
}
