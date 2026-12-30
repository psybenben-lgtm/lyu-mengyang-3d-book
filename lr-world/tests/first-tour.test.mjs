import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBrandVotePool5 } from '../src/scenes/brand2027/votePool5.js';
import { ONBOARDING_TASK, FIRST_TOUR_TASK } from '../src/services/rewardTasks.js';

globalThis.document = {createElement: () => ({})};
const { PlayerStore } = await import('../src/services/playerStore.js');
const card = {id:'tour-card', name:'test', packId:'test'};
const finish = {key:'gold', rank:1};
const guided = {guided:true};

async function player() {
  const store = new PlayerStore();
  await store.init();
  return store;
}
function memory() {
  let saved;
  globalThis.localStorage = {
    getItem: () => saved,
    setItem: (_, value) => { saved = value; },
  };
}
test('welcome, reload while revealing a card, backtracking and one final gift', async () => {
  memory();
  let store = await player();
  await store.grantExplorationTask(ONBOARDING_TASK.id, ONBOARDING_TASK.reward);
  assert.equal(store.getGachaTickets(),5);
  store = await player();
  assert.equal(store.profile.firstTour.stop,'entrance');
  assert.equal(await store.claimTourGift(),false);
  await store.setStarterCharacter('lion');
  await store.saveTourStep('gacha');
  const first = await store.drawPack(card,finish,guided);
  assert.equal(first.outcome,'new');
  assert.equal(first.newTier.key,'normal');
  store = await player();
  assert.equal(store.getGachaTickets(),4);
  assert.deepEqual(store.profile.firstTour.draw,{
    cardId:card.id,finish:'normal',prevFinish:null,outcome:'new',prevCount:0,newCount:1,upgraded:false
  });
  await assert.rejects(store.drawPack(card,finish,guided));
  await store.saveTourStep('stadium_2034');
  await store.saveTourStep('gacha');
  await assert.rejects(store.drawPack(card,finish,guided));
  await store.saveTourStep('recruit','pitch');
  store = await player();
  assert.equal(store.profile.firstTour.eventId,'pitch');
  await store.saveTourStep('gift');
  const save = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('disk full'); };
  await assert.rejects(store.claimTourGift());
  assert.equal(store.hasGranted(FIRST_TOUR_TASK.id),false);
  assert.equal(store.profile.firstTour.stop,'gift');
  assert.equal(store.getGachaTickets(),4);
  localStorage.setItem = save;
  assert.deepEqual(await Promise.all([store.claimTourGift(),store.claimTourGift()]),[true,false]);
  store = await player();
  assert.equal(await store.claimTourGift(),false);
  assert.equal(store.profile.firstTour,null);
  assert.equal(store.getGachaTickets(),9);
  assert.equal(store.profile.stats.gachaDraws,1);
});

test('a returning player keeps earlier grants, can try a free pack when out of tickets', async () => {
  memory();
  const old = await player();
  old.profile.rewardGrants = [ONBOARDING_TASK.id,'exp_entrance_starter'];
  await old.setStarterCharacter('mouse');
  const store = await player();
  assert.equal(store.profile.firstTour,undefined);
  assert.equal(store.getStarterCharacter(),'mouse');
  assert.equal(store.getGachaTickets(),0);
  await store.saveTourStep('gacha');
  const preview = await store.drawPack(card,finish,guided);
  assert.equal(preview.outcome,'preview');
  assert.equal(preview.newCount,0);
  assert.equal(store.profile.stats.gachaDraws,0);
  assert.equal(store.getCollectedCardIds().size,0);
  await store.saveTourStep('stadium_2034');
  await store.saveTourStep('gift');
  assert.equal(await store.claimTourGift(),true);
  assert.equal(store.getGachaTickets(),5);
});

test('same-card counts unlock new finishes and continue beyond diamond without extra rewards', async () => {
  memory();
  let store = await player();
  store.profile.stats.gachaTickets = 11;
  const labels = ['普通','普通','进阶','进阶','镭射','镭射','镭射','镭射','钻闪','钻闪','钻闪'];
  for (const [i, label] of labels.entries()) {
    const result = await store.drawPack(card);
    assert.equal(result.newCount,i+1);
    assert.equal(result.newTier.label,label);
    assert.equal(result.upgraded,[3,5,9].includes(i+1));
    store = await player();
    assert.equal(store.getCardCount(card.id),i+1);
    assert.equal(store.getCollectedCardIds().size,1);
    assert.equal(store.getGachaTickets(),10-i);
  }
});

test('one local crest choice and one ticket, including save error, quick taps and reload', async () => {
  memory();
  const store = await player();
  let pool = createBrandVotePool5(store);
  await assert.rejects(pool.confirmVote(5));
  const save = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('disk full'); };
  await assert.rejects(pool.confirmVote(2));
  assert.equal(pool.getState().total,0);
  assert.equal(store.getGachaTickets(),0);
  localStorage.setItem = save;
  const result = await Promise.all([pool.confirmVote(4),pool.confirmVote(0)]);
  assert.equal(result.filter(r => r.changed).length,1);
  const loaded = await player();
  pool = createBrandVotePool5(loaded);
  assert.equal((await pool.confirmVote(2)).changed,false);
  assert.equal(pool.getState().voted,4);
  assert.deepEqual(pool.getState().counts,[0,0,0,0,1]);
  assert.equal(loaded.getGachaTickets(),1);
});
