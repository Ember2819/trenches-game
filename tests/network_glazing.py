"""Check a real window event through the relay, down to the guest's mesh."""
def check_glazing(host, run, everyone, count):
    panes = "map.floors[0].glazing.items"
    everyone(f"{panes}.length==={count}&&{panes}.every(b=>!b.broken)")
    # Hit just one leaf, on its room side. Check that the same leaf goes
    # missing in both index buffers, leaving the others untouched.
    run(host, """(()=>{
      const {p,n}=map.floors[0].glazing.items.at(-1);
      breakables.hit({x:p.x-.3*n.x,y:p.y,z:p.z-.3*n.z,dx:n.x,dy:0,dz:n.z},.5);
      return true;
    })()""")
    everyone(panes+""".every((b,i,a)=>{
      const {index:{array:v},start:k}=b.ranges[0],open=i===a.length-1;
      return !!b.broken===open&&(v[k]===v[k+1]&&v[k]===v[k+2])===open;
    })""")
    print('Both clients opened the same window out of', count, flush=True)
