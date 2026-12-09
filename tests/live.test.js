import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLive,isLiveNow} from '../lib/live.js';

const schedule={
  url:'https://www.youtube.com/GKCTV/live',
  mode:'scheduled',
  startsAt:'2026-12-13T14:15:00-08:00',
  endsAt:'2026-12-13T19:00:00-08:00'
};

test('broadcast appears at 2:15 PM Pacific and disappears exactly at 7 PM',()=>{
  const settings=parseLive(schedule);
  for(const [time,visible] of [
    ['2026-12-13T14:14:59.999-08:00',false],
    ['2026-12-13T14:15:00-08:00',true],
    ['2026-12-13T18:59:59.999-08:00',true],
    ['2026-12-13T19:00:00-08:00',false],
    ['2026-12-14T14:15:00-08:00',false]
  ]) assert.equal(isLiveNow(settings,Date.parse(time)),visible,time);
});

test('visitors in other time zones share the same broadcast window',()=>{
  const settings=parseLive(schedule);
  assert.equal(isLiveNow(settings,Date.parse('2026-12-13T22:15:00Z')),true);
  assert.equal(isLiveNow(settings,Date.parse('2026-12-14T07:15:00+09:00')),true);
  assert.equal(isLiveNow(settings,Date.parse('2026-12-14T12:00:00+09:00')),false);
});

test('ambiguous time zones, invalid windows and lookalike links fail validation',()=>{
  assert.throws(()=>parseLive({...schedule,startsAt:'2026-12-13T14:15:00'}));
  assert.throws(()=>parseLive({...schedule,endsAt:schedule.startsAt}));
  assert.throws(()=>parseLive({...schedule,endsAt:'not-a-date'}));
  assert.throws(()=>parseLive({...schedule,url:'https://youtube.com.example.com/live'}));
});

test('older manual settings remain supported',()=>{
  assert.equal(isLiveNow(parseLive({url:schedule.url,isLive:true})),true);
  assert.equal(isLiveNow(parseLive({url:schedule.url,isLive:false})),false);
  assert.equal(isLiveNow(null),false);
});
