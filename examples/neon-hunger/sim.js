function newMaze() {
  const cell = (x,z) => ({x:x+.5, z:z+.5});
  const player = {...cell(7,1), yaw:0};
  const portals = [cell(1,7), cell(13,7)];
  const enemies = ['#ff305e','#ad60ff','#ff962b'].map((color,i) =>
    ({...cell([7,1,13][i],13), color}));
  const map = Array.from({length:15}, (_,z) => Array.from({length:15}, (_,x) =>
    x && z && x<14 && z<14 && (x%2 || z%2) ? '.' : '#'));
  const dirs = [[0,1],[1,0],[0,-1],[-1,0]];
  const open = (x,z) => map[Math.floor(z)]?.[Math.floor(x)] === '.';
  function distances() {
    const queue = [[Math.floor(player.x),Math.floor(player.z)]];
    const dist = map.map(row => row.map(() => Infinity));
    dist[queue[0][1]][queue[0][0]] = 0;
    for (const [x,z] of queue) {
      for (const [dx,dz] of dirs) {
        const a=x+dx, b=z+dz;
        if (open(a,b) && dist[b][a] === Infinity) {
          dist[b][a] = dist[z][x]+1;
          queue.push([a,b]);
        }
      }
    }
    return dist;
  }
  // Close random links while preserving loops, reachability and the sightline.
  const links = [];
  for (let z=1; z<14; z++) for (let x=1; x<14; x++) {
    if ((x+z)%2 && x!==7) links.push([x,z]);
  }
  let closed=0;
  while (links.length && closed<24) {
    const [[x,z]] = links.splice(Math.floor(Math.random()*links.length),1);
    map[z][x]='#';
    const dx=x%2?0:1, dz=1-dx;
    const deadEnd = [-1,1].some(s => dirs.filter(([a,b]) =>
      open(x+s*dx+a,z+s*dz+b)).length<2);
    if (deadEnd || distances().some((row,j)=>row.some((d,i)=>open(i,j)&&!isFinite(d))))
      map[z][x]='.';
    else closed++;
  }
  const items=[];
  for (let z=1; z<14; z+=2) for (let x=1; x<14; x+=2) {
    if ((z===1 && x===7) || (z===7 && (x===1 || x===13))) continue;
    items.push({...cell(x,z), power:(x===3 || x===11) && (z===3 || z===11)});
  }
  const game = {grid:map.map(r=>r.join('')), player,enemies,items,portals,
    total:items.length, time:0, power:0, status:'playing', tick};
  const range = p => Math.hypot(p.x-player.x,p.z-player.z);
  const clear = (x,z) => [-.19,.19].every(a=>[-.19,.19].every(b=>open(x+a,z+b)));
  let warpLock=false, field, lastCell;
  function tick(dt,forward=0,strafe=0) {
    const c=Math.cos(player.yaw), s=Math.sin(player.yaw);
    const speed=3.1/Math.max(1,Math.hypot(forward,strafe));
    while (dt>0 && game.status==='playing') {
      const h=Math.min(dt,1/60);
      dt-=h;
      game.time+=h;
      game.power=Math.max(0,game.power-h);
      const x=player.x+(s*forward+c*strafe)*speed*h;
      const z=player.z+(c*forward-s*strafe)*speed*h;
      if (clear(x,player.z)) player.x=x;
      if (clear(player.x,z)) player.z=z;
      const gate=portals.findIndex(p=>range(p)<.46);
      if (gate>=0 && !warpLock) Object.assign(player,portals[1-gate]);
      warpLock=gate>=0;
      const index=items.findIndex(p=>range(p)<.53);
      if (index>=0) {
        if (items.splice(index,1)[0].power) game.power=8;
        if (!items.length) { game.status='won'; return; }
      }
      const key=Math.floor(player.z)*15+Math.floor(player.x);
      if (key!==lastCell) { field=distances(); lastCell=key; }
      for (const [i,e] of enemies.entries()) {
        if (game.time < (e.rest||0)) continue;
        if (game.time>2+i && game.time>(e.rest||0)) {
          if (!e.target) {
            let best=-Infinity;
            for (const [a,b] of dirs) {
              const nx=e.x+a, nz=e.z+b;
              if (!open(nx,nz)) continue;
              const d=field[Math.floor(nz)][Math.floor(nx)];
              const score=(game.power?d:-d)+Math.random()*[.2,2.5,3.5][i];
              if (score>best) { best=score; e.target={x:nx,z:nz}; }
            }
          }
          const dx=e.target.x-e.x, dz=e.target.z-e.z;
          const step=h*(game.power?1.1:[1.45,1.7,1.9][i]);
          if (Math.hypot(dx,dz)<=step) {
            Object.assign(e,e.target);
            e.target=null;
          } else { e.x+=Math.sign(dx)*step; e.z+=Math.sign(dz)*step; }
        }
        if (range(e)<.52) {
          if (!game.power) { game.status='lost'; return; }
          Object.assign(e,cell(player.x<7.5?13:1,player.z<7.5?13:1),
            {target:null,rest:game.time+2});
        }
      }
    }
  }
  return game;
}
