export const categories = ['Technology & Innovation','Design & Architecture','Energy & Sustainability','Manufacturing & Industry','Lifestyle & Consumer','Health & Wellness','Media & Entertainment','Education & Learning','Mobility & Logistics','Business & Services'];
export const halls = categories.map((category,i)=>({hallId:`H${String(i+1).padStart(2,'0')}`,name:`Hall ${String(i+1).padStart(2,'0')}`,category,order:i+1}));
export function boothsFor(hallId) {
  return Array.from({length:50},(_,i)=>({boothId:`${hallId}-B${String(i+1).padStart(3,'0')}`,hallId,zone:Math.floor(i/10)+1,slotNumber:i+1,status:'available',exhibitor:null}));
}
export function hallPosition(order) { return [(order<=5?-1:1)*29, -42+((order-1)%5)*24]; }
export function boothPosition(slot) { const i=slot-1; return [(i%10<5?-1:1)*(7+(i%5)*5),-30+Math.floor(i/10)*15]; }
export function canWalk(x,z,interior=false) {
  if(interior) return Math.abs(x)<32 && z>-39 && z<40 && !Array.from({length:50},(_,i)=>boothPosition(i+1)).some(([bx,bz])=>Math.abs(x-bx)<2.35 && Math.abs(z-bz)<2.35);
  return Math.abs(x)<53 && z>-60 && z<83 && !halls.some(h=>{const [hx,hz]=hallPosition(h.order);return Math.abs(x-hx)<16 && Math.abs(z-hz)<9.5;}) && !(Math.abs(x)<12.8 && z>61 && z<74);
}
