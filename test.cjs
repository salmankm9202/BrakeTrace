const {test} = require('node:test')
const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(__dirname+'/index.html','utf8')
const engine = html.split('<script id="engine">')[1].split('</script>')[0]
const {parseDrive,analyze} = require('node:vm').runInNewContext(engine+';({parseDrive,analyze})')
const parse = s => parseDrive('time_s,speed_kmh\n'+s)
test('trapezoidal distance with irregular sampling',()=>{
  assert.equal(analyze(parse('0,0\n2,36\n5,36'),3).distance,.04)
})
test('equal threshold merges adjacent intervals and splits after acceleration',()=>{
  const {events}=analyze(parse('0,36\n1,25.2\n2,14.4\n3,36\n4,0'),3)
  assert.equal(events.length,2)
  assert.equal(events[0].end,2)
  assert.equal(events[1].peak,10)
})
test('steady speed has no events',()=>assert.equal(analyze(parse('0,10\n2,10'),3).events.length,0))
for(const invalid of ['0,1','1,0\n1,1','0,4\n1,-3','0,4\n1,','0,2\n1,NaN','2,3\n1,0']){
  test('reject '+JSON.stringify(invalid),()=>assert.throws(()=>parse(invalid)))
}
