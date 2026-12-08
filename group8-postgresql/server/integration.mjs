// Trusted event adapter. Booking, trip and waitlist owners publish only committed events.
import {categories} from '../src/api.js';
export function buildEvent(input){
 const {eventId,userId,type,referenceId,data={}}=input;
 if(typeof eventId!=='string'||!eventId||eventId.length>200||!Number.isSafeInteger(userId)||userId<1||!Number.isSafeInteger(referenceId)||referenceId<1||!categories.some(c=>c[0]===type)||!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid event');
 const field=(key,optional=false)=>{const v=data[key];if(optional&&v==null)return '';if(typeof v!=='string'||!v.trim()||v.length>500)throw Error('Invalid '+key);return v.trim()};
 const time=(key,mustBeFuture=false)=>{const v=field(key);const t=Date.parse(v);if(!Number.isFinite(t)||(mustBeFuture&&t<=Date.now()))throw Error('Invalid '+key);return new Intl.DateTimeFormat('en-BD',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(t)};
 let title,message;
 switch(type){
 case 'BOOKING_CONFIRMED':title='Booking confirmed';message=`Seat ${field('seat')} on ${field('route')} confirmed. Departure: ${time('departure')}. Boarding: ${field('boarding',true)||'Check booking details'}.`;break;
 case 'BOOKING_CANCELLED':title='Booking cancelled';message=`Seat ${field('seat')} on ${field('route')} cancelled. ${data.reassigned===true?'Your seat has been reassigned to a waitlisted rider.':'Your seat is now available for others.'}`;break;
 case 'TRIP_REMINDER':title='Upcoming trip';message=`${field('route')} departs at ${time('departure')}. Seat ${field('seat')}. Boarding: ${field('boarding',true)||'Check booking details'}.`;break;
 case 'TRIP_CANCELLED':title='Trip cancelled';message=`${field('route')} departing ${time('departure')} has been cancelled.`;break;
 case 'TRIP_RESCHEDULED':title='Trip rescheduled';message=`${field('route')}: departure changed from ${time('oldDeparture')} to ${time('departure')}.`;break;
 case 'WAITLIST_SEAT_OFFER':title='Seat offer available';message=`Seat ${field('seat')} on ${field('route')} is available. Accept before ${time('deadline',true)} (Bangladesh time).`;break;
 case 'WAITLIST_OFFER_EXPIRED':title='Seat offer expired';message=`Your offer for seat ${field('seat')} on ${field('route')} expired.`;break;
 case 'GENERAL_UPDATE':title='Campus bus update';message=field('message');break;
 }
 return {eventId,userId,type,referenceId,title,message,data};
}
