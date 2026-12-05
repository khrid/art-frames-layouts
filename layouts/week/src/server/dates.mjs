export function localDate(date, timezone) {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const value=key=>parts.find(part=>part.type===key).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
// Fork: the days the week view shows. From today, or from this week's Monday.
export function weekDays(today,{fromMonday=false,count=7}={}) {
  const day=new Date(today+'T12:00:00Z');
  if(fromMonday) day.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7));
  return Array.from({length:count},(_,index)=>new Date(day.valueOf()+index*86400000).toISOString().slice(0,10));
}
export function syncDay(now,timezone,at='03:00') {
  const day=localDate(now,timezone),clock=new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  if(clock>=at) return day;
  const previous=new Date(day+'T12:00:00Z');previous.setUTCDate(previous.getUTCDate()-1);
  return previous.toISOString().slice(0,10);
}
