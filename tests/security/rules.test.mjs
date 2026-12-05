import { before, after, beforeEach, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection, query, where, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

let env;
before(async () => {
  env = await initializeTestEnvironment({projectId:'demo-thriftx',
    firestore:{rules:readFileSync('firestore.rules','utf8')},
    storage:{rules:readFileSync('storage.rules','utf8')}});
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    await Promise.all([
      setDoc(doc(db,'users','buyer'),{role:'buyer',name:'Buyer'}),
      setDoc(doc(db,'users','seller'),{role:'seller'}),
      setDoc(doc(db,'users','pending'),{role:'seller_pending'}),
      setDoc(doc(db,'users','fakeadmin'),{role:'admin'}),
      setDoc(doc(db,'products','p'),{sellerId:'seller',approvalStatus:'pending',isLive:false,price:100,stock:2,isApproved:false}),
      setDoc(doc(db,'products','live'),{sellerId:'seller',approvalStatus:'approved',isLive:true,price:100,stock:2}),
      setDoc(doc(db,'orders','o'),{buyerId:'buyer',sellerId:'seller',payment_status:'paid',total:118,status:'pending'}),
      setDoc(doc(db,'shiprocket_shipments','o-A'),{buyerId:'buyer',sellerId:'seller',awb:'sample'}),
      setDoc(doc(db,'payment_intents','order_1'),{buyerId:'buyer',amount:11800})
    ]);
  });
});
const db=uid=>env.authenticatedContext(uid).firestore();
test('profiles are private; owner cannot escalate; only custom claims authorize admin',async()=>{
  await assertSucceeds(getDoc(doc(db('buyer'),'users','buyer')));
  await assertFails(getDoc(doc(db('buyer'),'users','seller')));
  await assertFails(updateDoc(doc(db('buyer'),'users','buyer'),{role:'admin'}));
  await assertFails(updateDoc(doc(db('buyer'),'users','buyer'),{shiprocketPickupLocation:'forged'}));
  await assertFails(getDoc(doc(db('fakeadmin'),'users','buyer')));
  const admin=env.authenticatedContext('operator',{role:'superadmin'}).firestore();
  await assertSucceeds(updateDoc(doc(admin,'users','pending'),{role:'seller'}));
  await assertSucceeds(setDoc(doc(db('new'),'users','new'),{role:'seller_pending',name:'New',storeName:'Shop'}));
  await assertFails(setDoc(doc(db('attacker'),'users','attacker'),{role:'seller'}));
});
test('seller cannot approve or publish own products',async()=>{
  await assertSucceeds(updateDoc(doc(db('seller'),'products','p'),{price:125}));
  await assertFails(updateDoc(doc(db('seller'),'products','p'),{approvalStatus:'approved',isLive:true}));
  await assertFails(updateDoc(doc(db('seller'),'products','p'),{isApproved:true}));
  await assertFails(updateDoc(doc(db('seller'),'products','p'),{sellerId:'buyer'}));
  await assertFails(setDoc(doc(db('pending'),'products','p2'),{sellerId:'pending',approvalStatus:'pending',isLive:false,price:100,stock:1}));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(),'products','live')));
});
test('order and payment writes require trusted server; reads are participant-scoped',async()=>{
  await assertSucceeds(getDoc(doc(db('buyer'),'orders','o')));
  await assertSucceeds(getDoc(doc(db('seller'),'orders','o')));
  await assertFails(getDoc(doc(db('stranger'),'orders','o')));
  await assertFails(getDocs(collection(db('buyer'),'orders')));
  await assertSucceeds(getDocs(query(collection(db('buyer'),'orders'),where('buyerId','==','buyer'))));
  await assertFails(setDoc(doc(db('buyer'),'orders','forged'),{buyerId:'buyer',sellerId:'seller',payment_status:'paid'}));
  await assertFails(updateDoc(doc(db('seller'),'orders','o'),{total:1}));
  await assertFails(updateDoc(doc(db('buyer'),'orders','o'),{payment_status:'paid'}));
  await assertSucceeds(updateDoc(doc(db('seller'),'orders','o'),{status:'processing'}));
  await assertFails(updateDoc(doc(db('seller'),'shiprocket_shipments','o-A'),{awb:'forged'}));
  await assertFails(getDoc(doc(db('buyer'),'payment_intents','order_1')));
});
test('storage owner path and image type enforced; avatar private',async()=>{
  const seller=env.authenticatedContext('seller').storage();
  const buyer=env.authenticatedContext('buyer').storage();
  const bytes=new Uint8Array([1,2,3]);
  await assertSucceeds(uploadBytes(ref(seller,'products/seller/test.png'),bytes,{contentType:'image/png'}));
  await assertFails(uploadBytes(ref(buyer,'products/seller/test.png'),bytes,{contentType:'image/png'}));
  await assertFails(uploadBytes(ref(buyer,'products/buyer/test.svg'),bytes,{contentType:'image/svg+xml'}));
  await assertSucceeds(uploadBytes(ref(buyer,'users/buyer/avatar.jpg'),bytes,{contentType:'image/jpeg'}));
  await assertFails(getBytes(ref(seller,'users/buyer/avatar.jpg')));
  await assertFails(uploadBytes(ref(buyer,'unrecognized/file.png'),bytes,{contentType:'image/png'}));
});
