(() => {
  const stages = [
    { name: 'トイレの廊下', image: 'assets/stage-1.jpg' },
    { name: '教室', image: 'assets/stage-2.jpg' },
    { name: '大きな橋', image: 'assets/stage-3.jpg' },
    { name: '国会議事堂前', image: 'assets/stage-4.jpg' },
    { name: 'ホワイトハウス前', image: 'assets/stage-5.jpg' }
  ];
  const maxHp = 100;
  const state = {
    names: ['パグ', 'メガネ'],
    hp: [maxHp, maxHp],
    turn: 0,
    round: 1,
    phase: 'opening',
    pending: null,
    awaitingReveal: false,
    pendingFinish: false,
    active: false
  };
  const $ = (id) => document.getElementById(id);

  function pickStage() {
    const index = Math.floor(Math.random() * stages.length);
    $('arena').style.backgroundImage = `linear-gradient(180deg, #11122230, #11122220 50%, #10111cbb), url("${stages[index].image}")`;
    $('arena').dataset.stage = String(index);
    $('stage-name').textContent = `📍 ${stages[index].name}`;
  }

  function refresh() {
    const receiving = state.phase === 'receive';
    const waitingForTap = state.awaitingReveal;
    for (let i = 0; i < 2; i += 1) {
      $(`player-name-${i}`).textContent = state.names[i];
      $(`hud-name-${i}`).textContent = state.names[i];
      $(`hp-text-${i}`).textContent = `${state.hp[i]} / ${maxHp}`;
      $(`hp-bar-${i}`).style.width = `${state.hp[i]}%`;
      $(`hp-bar-${i}`).style.background = state.hp[i] <= 30
        ? 'linear-gradient(90deg,#ff527e,#ff9a76)'
        : 'linear-gradient(90deg,#5ce1c1,#d7f777)';
      $(`fighter-${i}`).classList.toggle('active', state.active && state.turn === i);
      $(`hud-player-${i}`).classList.toggle('active', state.active && state.turn === i);
    }

    $('round-label').textContent = `ROUND ${state.round}`;
    $('action-heading').textContent = receiving
      ? `${state.names[state.turn]}：ダメージと反撃を入力`
      : `${state.names[state.turn]}：攻撃セリフ`;
    $('dialogue-speaker').textContent = (receiving || waitingForTap) && state.pending
      ? state.names[state.pending.attacker]
      : state.names[state.turn];
    $('dialogue-text').textContent = (receiving || waitingForTap) && state.pending
      ? waitingForTap && state.pending.damage !== undefined
        ? `ダメージ：${state.pending.damage}\n${state.pending.quote}`
        : state.pending.quote
      : '';
    $('attack-fields').classList.toggle('hidden', receiving);
    $('damage-fields').classList.toggle('hidden', !receiving);
    $('line').required = !receiving;
    $('reaction').required = receiving;
    $('incoming-quote').classList.toggle('hidden', !receiving);
    $('incoming-quote').textContent = receiving && state.pending
      ? `${state.names[state.pending.attacker]}「${state.pending.quote}」`
      : '';
    $('action-panel').classList.toggle('hidden', !state.active || waitingForTap);
    $('tap-to-continue').classList.toggle('hidden', !state.active || !waitingForTap);
  }

  function finish() {
    state.active = false;
    state.pendingFinish = false;
    const winner = state.hp[0] > 0 ? 0 : 1;
    $('winner-text').textContent = `${state.names[winner]}の勝ち！`;
    $('result-copy').textContent = '相手のメンタルを削りきった！ナイスバトル！';
    $('battle').classList.add('hidden');
    $('result').classList.remove('hidden');
  }

  function startGame() {
    state.names = [
      $('name-one').value.trim() || 'パグ',
      $('name-two').value.trim() || 'メガネ'
    ];
    state.hp = [maxHp, maxHp];
    state.turn = 0;
    state.round = 1;
    state.phase = 'opening';
    state.pending = null;
    state.awaitingReveal = false;
    state.pendingFinish = false;
    state.active = true;
    $('line').value = '';
    $('damage').value = '20';
    $('reaction').value = '';
    $('result').classList.add('hidden');
    $('setup').classList.add('hidden');
    $('battle').classList.remove('hidden');
    pickStage();
    refresh();
  }

  $('attack-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.active) return;

    if (state.phase === 'opening') {
      const quote = $('line').value.trim();
      state.pending = { attacker: state.turn, quote };
      state.turn = 1 - state.turn;
      state.phase = 'receive';
      state.awaitingReveal = true;
      $('line').value = '';
      refresh();
      return;
    }

    const defender = state.turn;
    const previousAttacker = state.pending.attacker;
    const damage = Number($('damage').value);
    if (!Number.isInteger(damage) || damage < 0 || damage > 100) {
      $('damage').setCustomValidity('ダメージは0から100で入力してね。');
      $('damage').reportValidity();
      $('damage').setCustomValidity('');
      return;
    }

    const counterLine = $('reaction').value.trim();
    state.hp[defender] = Math.max(0, state.hp[defender] - damage);
    $('reaction').value = '';
    if (state.hp[defender] === 0) {
      state.pending = { attacker: defender, damage, quote: counterLine };
      state.pendingFinish = true;
      state.awaitingReveal = true;
      refresh();
      return;
    }

    state.pending = { attacker: defender, damage, quote: counterLine };
    state.turn = previousAttacker;
    state.phase = 'receive';
    state.awaitingReveal = true;
    state.round += 1;
    refresh();
  });

  function continueTurn(event) {
    // Mobile browsers can miss a synthesized click after a tap. Handle the
    // touch/pointer release directly and let the state guard suppress the
    // follow-up click event.
    if (!state.active || !state.awaitingReveal) return;
    state.awaitingReveal = false;
    if (state.pendingFinish) {
      finish();
      return;
    }
    refresh();
  }

  $('tap-to-continue').addEventListener('click', continueTurn);
  $('tap-to-continue').addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') continueTurn(event);
  });
  $('tap-to-continue').addEventListener('touchend', (event) => {
    event.preventDefault();
    continueTurn(event);
  }, { passive: false });

  $('start-game').addEventListener('click', startGame);
  $('rematch').addEventListener('click', startGame);
  $('new-game-top').addEventListener('click', () => {
    state.active = false;
    $('battle').classList.add('hidden');
    $('result').classList.add('hidden');
    $('setup').classList.remove('hidden');
  });
})();
