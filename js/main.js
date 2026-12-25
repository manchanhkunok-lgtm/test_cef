const OPEN_TIME = 3400;   // thời gian mở màn (ms)
const LOAD_TIME = 5000;
const CLEAR_DELAY = 3000;  // video hiện bao lâu thì giảm mờ (ms)
const VIDEO_VOLUME = 0.6;   // tiếng của video nền, 0 -> 1   // thời gian loading giả lập (ms)

const $ = id => document.getElementById(id);
const video = $('video'), body = document.body;
let run = 0, timers = [];

video.addEventListener('error', () => video.style.display = 'none');
/* ---------- ÂM THANH ---------- */
const VOLUME = 0.9;   // 0 -> 1
const SOUNDS = {      // tên bước trong kịch bản : file âm thanh
  open:    new Audio('audio/curtain.mp3'),
  beat:    new Audio('audio/heartbeat.mp3'),
  closing: new Audio('audio/vanish.mp3'),
};
Object.values(SOUNDS).forEach(a => { a.preload = 'auto'; a.volume = VOLUME; });

function playSound(name){
  const a = SOUNDS[name];
  if (!a) return;
  a.currentTime = 0;
  a.play().catch(() => {});
}
const stopSounds = () => Object.values(SOUNDS).forEach(a => a.pause());

/* ---------- NHẠC NỀN ---------- */
// Chép nhạc của bạn đè lên audio/music.mp3
const MUSIC_VOLUME = 0.5;    // 0 -> 1
const MUSIC_STEP = 'hud';    // 'hud' = phát khi video hiện, 'open' = phát ngay từ lúc mở màn
const music = new Audio('audio/music.mp3');
music.loop = true;
music.preload = 'auto';
music.volume = MUSIC_VOLUME;
let musicOn = false;         // kịch bản đã đến đoạn có nhạc chưa

function startMusic(){
  musicOn = true;
  music.currentTime = 0;
  music.play().catch(() => {});   // bị chặn thì cú bấm đầu tiên sẽ phát
}

/* ---------- VIDEO NỀN ---------- */
function startVideo(){
  video.currentTime = 0;
  video.muted = false;
  video.volume = VIDEO_VOLUME;
  video.play().catch(() => {       // bị chặn tiếng: chạy câm, chờ cú bấm đầu tiên
    video.muted = true;
    video.play().catch(() => {});
  });
}

/* ---------- KỊCH BẢN: [chờ bao lâu (ms), class thêm vào body] ---------- */
const STEPS = [
  [400,             'open'],      // 1. mở màn
  [OPEN_TIME,       'zoom'],      // 2. logo đen to -> thu nhỏ
  [2300,            'neon'],      // 3. neon chạy, nền mờ
  [2900,            'beat'],      // 4. lên màu + nhịp tim
  [2500,            'closing'],   // 5. khép thành vệt sáng rồi chớp tắt
  [1600,            'hud'],       //    hiện logo nhỏ góc phải
  [700,             'loading'],   // 6. loading
];

function play(){
  const id = ++run;                 // huỷ lượt cũ nếu chạy lại
  timers.forEach(clearTimeout);
  timers = [];
  stopSounds();
  video.pause();
  music.pause();
  musicOn = false;
  body.className = '';
  body.style.setProperty('--open', OPEN_TIME + 'ms');
  setProgress(0);
  void body.offsetWidth;

  let time = 0;
  for (const [wait, name] of STEPS) {
    time += wait;
    timers.push(setTimeout(() => {
      body.classList.add(name);
      playSound(name);
      if (name === MUSIC_STEP) startMusic();
      if (name === 'hud') startVideo();   // chớp tắt xong mới hiện video
    }, time));
    if (name === 'hud')
      timers.push(setTimeout(() => body.classList.add('clear'), time + CLEAR_DELAY));
  }
  timers.push(setTimeout(() => simulateLoading(id), time + 500));
}

/* ---------- LOADING ---------- */
// Game thật chỉ cần gọi: setProgress(0..100)
function setProgress(p){
  p = Math.max(0, Math.min(100, p));
  $('fill').style.width = p + '%';
  $('percent').textContent = Math.floor(p);
  $('status').textContent =
    p >= 100 ? 'SẴN SÀNG' : p >= 70 ? 'ĐANG VÀO GAME' :
    p >= 30 ? 'ĐANG TẢI TÀI NGUYÊN' : 'ĐANG KHỞI TẠO';
  body.classList.toggle('done', p >= 100);
}

// Giả lập để test - khi có game thật thì xoá hàm này
function simulateLoading(id){
  let start;
  requestAnimationFrame(function step(t){
    if (id !== run) return;
    start ??= t;
    const k = Math.min((t - start) / LOAD_TIME, 1);
    setProgress(k * 100);
    if (k < 1) requestAnimationFrame(step);
    else onLoadingComplete();
  });
}

function onLoadingComplete(){
  // TODO: chuyển vào game, ví dụ: location.href = 'game.html';
}

/* ---------- TỰ CHẠY ---------- */
// Trình duyệt có thể chặn tiếng khi người dùng chưa bấm gì: hình vẫn chạy,
// và cú bấm / phím đầu tiên sẽ mở khoá tiếng cho các đoạn sau.
function unlockSounds(){
  if (musicOn) {
    if (music.paused) music.play().catch(() => {});
  } else {                                  // chưa tới đoạn nhạc: mở khoá trước
    music.muted = true;
    music.play().then(() => { if (!musicOn) music.pause(); music.muted = false; })
                .catch(() => { music.muted = false; });
  }
  if (!video.paused) {                      // video đang chạy câm -> bật tiếng
    video.muted = false;
    video.volume = VIDEO_VOLUME;
  }
  Object.values(SOUNDS).forEach(a => {
    if (!a.paused) return;
    a.muted = true;
    a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; })
            .catch(() => { a.muted = false; });
  });
}
addEventListener('click', unlockSounds, { once: true });
addEventListener('keydown', unlockSounds, { once: true });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r') play(); });
play();
