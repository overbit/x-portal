import test from 'node:test'
import assert from 'node:assert/strict'
import {allowedNavigation,gamePage,guardNavigation,navigationOrigin,navigationErrorCode} from '../electron/navigation.js'

test('official Remote Play origin is allowed without broadening trusted hosts',()=>{
  assert.equal(allowedNavigation('https://play.xbox.com/remoteplay'),true)
  assert.equal(allowedNavigation('https://www.xbox.com/play/remote'),true)
  for(const url of ['http://play.xbox.com/remoteplay','https://play.xbox.com.evil.test/remoteplay',
    'https://play.xbox.com@evil.test/remoteplay','https://user:password@play.xbox.com/remoteplay',
    'https://play.xbox.com:8080/remoteplay','https://other.xbox.com/remoteplay','file:///tmp/remoteplay']) {
    assert.equal(allowedNavigation(url),false)
    assert.equal(gamePage(url),false)
  }
})
test('new gameplay routes activate controls but sign-in and unrelated routes do not',()=>{
  for(const url of ['https://play.xbox.com/remoteplay','https://play.xbox.com/en-GB/remoteplay/session',
    'https://www.xbox.com/play/remote','https://xbox.com/en-US/play/consoles']) assert.equal(gamePage(url),true)
  for(const url of ['https://play.xbox.com/','https://play.xbox.com/auth/example',
    'https://play.xbox.com/remoteplayer','https://login.live.com/remoteplay']) assert.equal(gamePage(url),false)
})
test('navigation guard supports modern and legacy events and fails closed',t=>{
  const warn=t.mock.method(console,'warn',()=>{})
  let blocked=0
  const preventDefault=()=>{blocked++}
  guardNavigation({url:'https://play.xbox.com/remoteplay',preventDefault})
  guardNavigation({preventDefault},'https://login.live.com/oauth20_authorize.srf')
  assert.equal(blocked,0)
  guardNavigation({url:'https://user:password@evil.test/private?token=secret#fragment',preventDefault},'https://xbox.com/play')
  guardNavigation({url:'not-a-url',preventDefault},'https://xbox.com/play')
  guardNavigation({preventDefault})
  assert.equal(blocked,3)
  assert.deepEqual(warn.mock.calls.map(call=>call.arguments),[
    ['[X Play] Blocked navigation','https://evil.test'],
    ['[X Play] Blocked navigation','unknown'],
    ['[X Play] Blocked navigation','unknown'],
  ])
})
test('network diagnostics omit sensitive URL components and arbitrary error messages',()=>{
  assert.equal(navigationOrigin('https://user:password@login.live.com/path?code=secret#token'),'https://login.live.com')
  assert.equal(navigationOrigin('file:///Users/example/private'),'unknown')
  assert.equal(navigationOrigin(undefined),'unknown')
  assert.equal(navigationErrorCode('ERR_NAME_NOT_RESOLVED'),'ERR_NAME_NOT_RESOLVED')
  assert.equal(navigationErrorCode('ERR_FAILED https://login.live.com/?code=secret'),'UNKNOWN')
  assert.equal(navigationErrorCode(undefined),'UNKNOWN')
})
