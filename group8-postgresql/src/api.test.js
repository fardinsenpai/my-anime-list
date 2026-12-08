import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterPage,defaults,validatePreferences} from './api.js';
test('paging sorts newest first',()=>{const items=[1,3,2].map(i=>({notificationId:i,createdAt:new Date(i*1000).toISOString()}));assert.deepEqual(filterPage(items,{page:0,size:2}).content.map(n=>n.notificationId),[3,2]);assert.equal(filterPage(items,{page:1,size:2}).content[0].notificationId,1)});
test('unread and type filters',()=>{const items=[{notificationId:1,isRead:true,notificationType:'TRIP_REMINDER'},{notificationId:2,isRead:false,notificationType:'TRIP_REMINDER'},{notificationId:3,isRead:false,notificationType:'GENERAL_UPDATE'}];assert.equal(filterPage(items,{unreadOnly:true,type:'TRIP_REMINDER'}).content[0].notificationId,2)});
test('default preferences enabled and critical disable rejected',()=>{assert.ok(defaults().every(p=>p.enabled));assert.throws(()=>validatePreferences([{category:'TRIP_CANCELLED',enabled:false}]));assert.doesNotThrow(()=>validatePreferences([{category:'GENERAL_UPDATE',enabled:false}]))});
