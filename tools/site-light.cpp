// Short, cosine-weighted visibility rays for the contact atlas.
// Input is game geometry written by bake-site-light.mjs.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;
using u32=uint32_t;
using u8=uint8_t;
struct Point{
  float x,y,z;
  Point operator+(Point b)const{return {x+b.x,y+b.y,z+b.z};}
  Point operator-(Point b)const{return {x-b.x,y-b.y,z-b.z};}
  Point operator*(float t)const{return {x*t,y*t,z*t};}
  Point cross(Point b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  Point unit()const{return *this*(1.f/sqrtf(max(1e-20f,x*x+y*y+z*z)));}
};
struct Job{float first,n,x,y,w,h,mask,reverse;Point p[4];};
static_assert(sizeof(Job)==80);
static vector<Point> kernel;
static RTCScene scene;
struct Patch{
  Point normal,u,v;
  u32 mask;
  Patch(const Job &job){
    const Point *p=job.p;
    normal=(p[1]-p[0]).cross(p[3]-p[0]).unit()*(job.reverse?-1:1);
    u=(fabsf(normal.y)>.75f?Point{1,0,0}:Point{0,1,0}).cross(normal).unit();
    v=normal.cross(u);mask=u32(job.mask);
  }
  u8 shade(Point p)const{
    p=p+normal*.0055f;
    const float range=mask>=8?.92f:1.54f;
    float blocked=0;
    for(auto k:kernel){
      Point d=u*k.x+v*k.y+normal*k.z;
      RTCRayHit q{};
      q.ray.org_x=p.x;q.ray.org_y=p.y;q.ray.org_z=p.z;
      q.ray.dir_x=d.x;q.ray.dir_y=d.y;q.ray.dir_z=d.z;
      q.ray.tnear=.0015f;q.ray.tfar=range;q.ray.mask=mask;
      q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene,&q);
      float w=1-q.ray.tfar/range;
      // Preserve mid-distance overlap on broad cavities, fading to
      // neutral at the radius so no hard arc appears on a flat wall.
      blocked+=w*w;
    }
    const float a=blocked/kernel.size();
    return (u8)clamp(255.5f-250.f*a,0.f,255.f);
  }
};
int main(int argc,char**argv){
  if(argc!=4)return 2;
  ifstream in(argv[1],ios::binary);
  auto get=[&](){u32 x;in.read((char*)&x,4);return x;};
  const u32 w=get(),h=get(),count=get(),panels=get(),verts=get();
  const int rays=stoi(argv[3]);
  for(int i=0;i<rays;i++){
    float s=(i+.5f)/rays,t=2.39996323f*i;
    kernel.push_back({sqrtf(s)*cosf(t),sqrtf(s)*sinf(t),sqrtf(1.f-s)});
  }
  RTCDevice dev=rtcNewDevice(nullptr);
  scene=rtcNewScene(dev);
  for(u32 i=0;i<count;i++){
    const u32 n=get(),m=get(),mask=get();
    auto g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
    auto *v=rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,n);
    auto *f=rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,m);
    in.read((char*)v,n*12);in.read((char*)f,m*12);
    rtcSetGeometryMask(g,mask);rtcCommitGeometry(g);
    rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
  }
  vector<Job> jobs(panels);
  in.read((char*)jobs.data(),sizeof(Job)*panels);
  if(!in)return 3;
  rtcCommitScene(scene);
  vector<u8> image(w*h,255),small(verts,255);
  for(int j=0;j<8;j++)for(int i=0;i<256;i++)image[j*w+8+i]=i;
  #pragma omp parallel for schedule(dynamic,4)
  for(int k=0;k<(int)panels;k++){
    const auto &job=jobs[k];
    const Patch face(job);const Point *p=job.p;
    const int W=job.w,H=job.h;
    if(!W){
      const int n=job.n;
      Point mid={};
      for(int i=0;i<n;i++)mid=mid+p[i]*(1.f/n);
      for(int i=0;i<n;i++)small[int(job.first)+i]=face.shade(p[i]*.85f+mid*.15f);
      continue;
    }
    const int start=int(job.x)+w*int(job.y);
    for(int j=0;j<H;j++){
      const float t=(j+.104f)/(H-.792f);
      Point a=p[0]*(1-t)+p[3]*t,b=p[1]*(1-t)+p[2]*t;
      u8 *row=image.data()+start+j*w;
      for(int i=0;i<W;i++){
        float s=(i+.104f)/(W-.792f);
        row[i]=face.shade(a*(1-s)+b*s);
      }
      row[-1]=row[0];row[W]=row[W-1];
    }
    u8 *first=image.data()+start-1,*last=first+w*(H-1);
    copy_n(first,W+2,first-w);copy_n(last,W+2,last+w);
  }
  rtcReleaseScene(scene);rtcReleaseDevice(dev);
  ofstream out(argv[2],ios::binary);
  out.write((char*)image.data(),image.size());out.write((char*)small.data(),small.size());
  return out?0:4;
}
