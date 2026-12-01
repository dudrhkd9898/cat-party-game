// Quaternius Universal Animation Library 1·2 (Standard, CC0)에서 고양이에게 필요한 동작만 골라
// 뼈대 + 동작만 담은 작은 파일(public/figure/cat-moves.glb)로 만든다. 사람 모양 메시는 뺀다.
// 실행: node tools/pick-clips.mjs   (원본은 tools/ual-src/에 둔다. 받는 곳은 tools/README.md)
import { NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';

const PICK = {
  'UAL1_Standard.glb': [
    'Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land',
    'Punch_Jab', 'Punch_Cross', 'Hit_Chest', 'Hit_Head', 'Death01', 'Roll', 'Crouch_Idle_Loop',
    'Dance_Loop', 'Sitting_Idle_Loop', 'Push_Loop', 'Swim_Idle_Loop', 'Interact', 'PickUp_Table',
  ],
  'UAL2_Standard.glb': [
    'ClimbUp_1m_RM', 'NinjaJump_Start', 'NinjaJump_Idle_Loop', 'NinjaJump_Land', 'Hit_Knockback', 'Hit_Knockback_RM',
    'LayToIdle', 'Melee_Hook', 'Yes', 'Idle_No_Loop', 'Idle_FoldArms_Loop', 'Consume', 'OverhandThrow', 'Zombie_Scratch',
  ],
};

const io = new NodeIO();
const out = await io.read(new URL('./ual-src/UAL1_Standard.glb', import.meta.url).pathname);
const keep = new Set(PICK['UAL1_Standard.glb']);
const nodeByName = new Map(out.getRoot().listNodes().map((n) => [n.getName(), n]));

// 1) 기준 파일(UAL1)에서 안 쓰는 동작 지우기
for (const a of out.getRoot().listAnimations()) if (!keep.has(a.getName())) a.dispose();

// 2) UAL2의 동작을 같은 이름의 뼈에 옮겨 붙이기 (두 파일은 같은 뼈대)
const src = await io.read(new URL('./ual-src/UAL2_Standard.glb', import.meta.url).pathname);
const buf = out.getRoot().listBuffers()[0];
for (const a of src.getRoot().listAnimations()) {
  if (!PICK['UAL2_Standard.glb'].includes(a.getName())) continue;
  const anim = out.createAnimation(a.getName());
  for (const ch of a.listChannels()) {
    const target = nodeByName.get(ch.getTargetNode()?.getName());
    if (!target) continue;
    const s = ch.getSampler();
    const input = out.createAccessor().setType('SCALAR').setArray(s.getInput().getArray().slice()).setBuffer(buf);
    const o = s.getOutput();
    const output = out.createAccessor().setType(o.getType()).setArray(o.getArray().slice()).setBuffer(buf);
    const sampler = out.createAnimationSampler().setInput(input).setOutput(output).setInterpolation(s.getInterpolation());
    anim.addSampler(sampler).addChannel(out.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
  }
}

// 3) 가볍게: 손가락 동작(고양이는 벙어리장갑 손)과, 엉덩이·뿌리 말고 뼈 길이를 바꾸는 이동 값은 뺀다
//    (뼈 길이는 우리가 2등신으로 줄여 두었으므로, 원본 사람 길이로 되돌리면 안 된다)
const FINGER = /^(thumb|index|middle|ring|pinky)_|_leaf_/;
for (const a of out.getRoot().listAnimations()) for (const ch of a.listChannels()) {
  const n = ch.getTargetNode()?.getName() || '';
  const drop = FINGER.test(n) || ch.getTargetPath() === 'scale' || (ch.getTargetPath() === 'translation' && n !== 'root' && n !== 'pelvis');
  if (drop) { const s = ch.getSampler(); ch.dispose(); s.dispose(); }
}

// 4) 사람 메시와 재질은 빼고 뼈대만 남기기
for (const n of out.getRoot().listNodes()) if (n.getMesh()) { n.setMesh(null); n.setSkin(null); }
for (const m of out.getRoot().listMeshes()) m.dispose();
await out.transform(prune({ keepLeaves: true }));

const dest = new URL('../public/figure/cat-moves.glb', import.meta.url).pathname;
await io.write(dest, out);
console.log('saved', dest, out.getRoot().listAnimations().map((a) => a.getName()).join(' '));
