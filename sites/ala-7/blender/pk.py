import gzip,struct,json,numpy as np
A=__import__('os').environ['DADOS']+'/'
TY={'Uint32Array':'<u4','Uint16Array':'<u2','Uint8Array':'u1','Int16Array':'<i2','Int8Array':'i1','Float32Array':'<f4','Int32Array':'<i4'}
def load(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack_from('<I',b,4)[0];j=json.loads(b[8:8+n]);o=8+n
    o+= (-o)%4
    return j['meta'],{a['name']:np.frombuffer(b,TY[a['type']],a['length'],o+a['offset']) for a in j['arrays']}
