// TV 화면과 휴대폰 컨트롤러가 함께 쓰는 설정
const CatNet = (() => {
  const PREFIX = 'catparty-v1-';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 I, O 제외

  const CATS = [
    { name: '치즈', color: '#F29E38', dark: '#B86A12' },
    { name: '고등어', color: '#6C8EBF', dark: '#3F5E8C' },
    { name: '딸기', color: '#E5779A', dark: '#A8476A' },
    { name: '턱시도', color: '#3B3A45', dark: '#17161D' },
  ];

  // 기본은 PeerJS 무료 공개 서버. 테스트용으로 ?peerhost=localhost&peerport=9000 처럼 바꿀 수 있음
  function peerOptions() {
    const p = new URLSearchParams(location.search);
    const opts = {
      debug: 1,
      config: {
        // 직접 연결 경로를 찾는 데 쓰는 서버들. 여러 개를 둬서 하나가 막혀도 다른 걸 쓰게 함
        iceServers: [
          { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
          { urls: 'stun:stun.cloudflare.com:3478' },
          { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
        ],
        sdpSemantics: 'unified-plan',
      },
    };
    if (p.get('peerhost')) {
      opts.host = p.get('peerhost');
      opts.port = Number(p.get('peerport') || 9000);
      opts.path = p.get('peerpath') || '/';
      opts.secure = p.get('peersecure') === '1';
    }
    return opts;
  }

  // 테스트용 서버 설정을 컨트롤러 주소에도 그대로 넘겨주기 위한 부분
  function passthroughQuery() {
    const p = new URLSearchParams(location.search);
    const keep = new URLSearchParams();
    for (const k of ['peerhost', 'peerport', 'peerpath', 'peersecure']) {
      if (p.get(k)) keep.set(k, p.get(k));
    }
    const s = keep.toString();
    return s ? '&' + s : '';
  }

  function randomCode() {
    let s = '';
    for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    return s;
  }

  function hostId(code) {
    return PREFIX + code.toUpperCase();
  }

  return { CATS, peerOptions, passthroughQuery, randomCode, hostId };
})();
