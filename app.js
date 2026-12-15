

  // ── YouTube Highlights ──────────────────────────────────────────
let _sbAllVideos = [];
let _sbCurrentFilter = 'all';

let _sbPage = 0;
const _sbPageSize = 20;
let _sbFiltered = [];

async function loadSBHighlights(filter) {
  _sbCurrentFilter = filter;
  _sbPage = 0;
  document.querySelectorAll('[id^="sb-btn-"]').forEach(btn => {
    btn.style.background = 'var(--bg2)';
    btn.style.color = 'var(--text)';
  });
  const btnMap = {
    'all': 'all', 'ENGLAND: Premier League': 'pl', 'SPAIN: La Liga': 'll',
    'ITALY: Serie A': 'sa', 'GERMANY: Bundesliga': 'bl',
    'UEFA: Champions League': 'cl', 'FRANCE: Ligue 1': 'l1', 'saved': 'saved'
  };
  const activeId = 'sb-btn-' + (btnMap[filter] || 'all');
  const activeBtn = document.getElementById(activeId);
  if (activeBtn) { activeBtn.style.background = 'var(--green)'; activeBtn.style.color = '#fff'; }
  const grid = document.getElementById('sb-video-grid');
  grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text2);"><div style="font-size:28px;">⚽</div><div style="margin-top:8px;font-size:14px;">Loading highlights...</div></div>';
  let filtered = VIDEOS.filter(v => (filter === 'saved' || (!v.userPost && !v.playerPost)) && !_hlIsLive(v));
  if (filter === 'saved') {
    await _hlLoadUser();
    filtered = filtered.filter(v => _hl.saves.has(_hlId(v)));
  } else if (filter !== 'all') {
    const leagueMap = {
      'ENGLAND: Premier League': 'premier',
      'SPAIN: La Liga': 'la liga',
      'ITALY: Serie A': 'serie a',
      'GERMANY: Bundesliga': 'bundesliga',
      'UEFA: Champions League': 'champions',
      'FRANCE: Ligue 1': 'ligue',
    };
    const keyword = leagueMap[filter] || filter.toLowerCase();
    filtered = filtered.filter(v =>
      (v.title || '').toLowerCase().includes(keyword) ||
      (v.channelTitle || '').toLowerCase().includes(keyword) ||
      (v.competition || '').toLowerCase().includes(keyword)
    );
  }
  const q = (window._sbQuery || '').trim().toLowerCase();
  if (q) {
    filtered = filtered.filter(v => [v.title, v.competition, v.homeTeam, v.awayTeam, v.channelTitle, v.channel]
      .some(x => _decodeEntities(x || '').toLowerCase().includes(q)));
  }
  _sbAllVideos = filtered;
  _sbFiltered = filtered;
  if (!_sbFiltered.length) {
    const msg = q ? 'No highlights match "' + _highlightEsc(q) + '".' : (filter === 'saved' ? 'Nothing saved yet. Tap Save on a highlight to keep it here.' : 'No highlights found right now.');
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text2);">' + msg + '</div>';
    return;
  }
  renderSBPage(true);
}


function renderSBPage(reset) {
  const grid = document.getElementById('sb-video-grid');
  const start = _sbPage * _sbPageSize;
  const end = start + _sbPageSize;
  const slice = _sbFiltered.slice(start, end);
  const hasMore = _sbFiltered.length > end;

  const cards = slice.map((v, i) => {
    const thumb = v.thumbnail || 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E';
    const title = _highlightEsc(_decodeEntities(v.title || 'Highlight'));
    const channel = _highlightEsc(_hlLabel(v));
    const cardId = `sb-card-${_sbPage}-${i}`;
    
    // Store video data in a global map (safer than embedding in HTML)
    window._sbVideoCards = window._sbVideoCards || {};
    window._sbVideoCards[cardId] = v;
    
    return `
      <div onclick="openSBPlayerFromCard('${cardId}')" style="cursor:pointer;border-radius:12px;overflow:hidden;background:var(--bg2);box-shadow:var(--shadow-md);">
        <div style="position:relative;aspect-ratio:16/9;background:#111;">
          <img src="${thumb}" style="width:100%;height:100%;object-fit:cover;" onerror="this.src='data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E'">
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
            <div style="width:36px;height:36px;border-radius:50%;background:rgba(16,185,129,0.9);display:flex;align-items:center;justify-content:center;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
        </div>
        <div style="padding:8px;">
          <div style="font-size:11px;color:var(--green);font-weight:600;margin-bottom:3px;">${channel}</div>
          <div style="font-size:12px;color:var(--text);font-weight:500;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${title}</div>
        </div>
      </div>`;
  }).join('');

  const loadMoreBtn = hasMore ? `
    <div id="sb-load-more-wrap" style="grid-column:1/-1;text-align:center;padding:16px 16px 120px;">
      <button onclick="sbLoadMore()" style="padding:10px 32px;border-radius:20px;border:none;background:var(--green);color:#fff;font-size:13px;font-weight:600;cursor:pointer;">Load More</button>
    </div>` : '';

  if (reset) {
    grid.innerHTML = cards + loadMoreBtn;
  } else {
    const oldWrap = document.getElementById('sb-load-more-wrap');
    if (oldWrap) oldWrap.remove();
    grid.innerHTML += cards + loadMoreBtn;
  }
}

let _hlSearchTimer = null;
window.hlSearchInput = function(value) {
  window._sbQuery = value || '';
  clearTimeout(_hlSearchTimer);
  _hlSearchTimer = setTimeout(() => loadSBHighlights(_sbCurrentFilter), 200);
};

async function sbLoadMore() {
  _sbPage++;
  if (_sbPage * _sbPageSize < _sbFiltered.length) {
    renderSBPage(false);
    return;
  }
  const wrap = document.getElementById('sb-load-more-wrap');
  if (wrap) wrap.innerHTML = '<div style="color:var(--text2);font-size:13px;padding:10px;">All highlights loaded!</div>';
}

function openSBPlayerFromCard(cardId) {
  const videoData = window._sbVideoCards && window._sbVideoCards[cardId];
  if (!videoData) {
    console.error('Video not found:', cardId);
    alert('Error loading video');
    return;
  }
  openSBPlayer(videoData.title || 'Highlight', videoData);
}

function openSBPlayer(title, videoDataObj) {
  const overlay = document.getElementById('sb-player-overlay');
  document.getElementById('sb-player-title').textContent = title;
  const body = document.getElementById('sb-player-body');
  
  // videoDataObj is already an object, not JSON string
  const videoData = videoDataObj || {};

  let src = '';

  // Check all possible video sources in priority order
  if (videoData.embedUrl) {
    src = videoData.embedUrl;
  } else if (videoData.src) {
    src = videoData.src;
  } else if (videoData.videoId) {
    // YouTube video ID - build embed URL
    const cleanId = String(videoData.videoId).replace('yt_', '');
    src = `https://www.youtube.com/embed/${cleanId}?rel=0&modestbranding=1&showinfo=0&autoplay=1`;
  } else if (videoData.url) {
    src = videoData.url;
  }

  // Validate that we have a URL before attempting to play
  if (!src) {
    console.error('No valid video source found:', videoData);
    body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text2);">⚠️ Video source unavailable</div>';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    return;
  }

  // Use the same cleaning and start-time logic as the main feed for consistency
  if (typeof cleanEmbedUrl === 'function') src = cleanEmbedUrl(src);
  // Only add start time if it's a video file or we explicitly want to skip for YouTube
  // For YouTube embeds, we usually want to start from beginning unless specified
  if (typeof addStartTime === 'function' && src && !src.includes('youtube.com') && !src.includes('youtu.be')) {
    src = addStartTime(src);
  }

  body.innerHTML = `
    <div style="position:relative;width:100%;height:100%;">
      <iframe src="${src}" width="100%" height="100%" style="border:none;display:block;height:100%;" allowfullscreen allow="autoplay; fullscreen"></iframe>
      <div style="position:absolute;bottom:0;left:0;right:0;height:50px;background:#000;pointer-events:none;z-index:10;"></div>
    </div>`;
  overlay.style.display = 'flex';
  overlay.style.flexDirection = 'column';
}

function closeSBPlayer() {
  document.getElementById('sb-player-overlay').style.display = 'none';
  document.getElementById('sb-player-body').innerHTML = '';
}

// Auto load when highlights page opens
document.addEventListener('DOMContentLoaded', () => {
  const origSwitch = window.switchPage;
  window.switchPage = function(page, el) {
    if (origSwitch) origSwitch(page, el);
    if (page === 'highlights' && _sbAllVideos.length === 0) {
      loadSBHighlights('all');
    }
  };
});

/* ═══════════════════════════════════════════
   LIVE SCORES ENGINE
   Firestore → liveScores/current
   GitHub Actions bot updates this every 5 minutes.
═══════════════════════════════════════════ */

let lsCurrentFilter = 'all';
let lsData = [];

let _liveScoresUnsub = null;
let _liveScoresSubscribers = [];

let _liveScoresFirebaseRetry = null;
let _liveScoresRetryCount = 0;
// Last snapshot received from Firestore, so a subscriber registered AFTER
// the connection is already live (e.g. the Live page, opened well after
// the ticker already connected) can be caught up immediately instead of
// waiting for a document change that may never come again that day.
let _lastLiveScoresMatches = null;
let _lastLiveScoresHasLive = false;
let _mainListSubscribed = false;

// Registers a live-scores handler and — critically — immediately replays
// the most recent data to it if we already have some, instead of leaving
// it silently empty until the next Firestore write (which may not happen
// again once the day's fixtures are done).
function _registerLiveScoresSubscriber(handler) {
  if (!_liveScoresSubscribers.includes(handler)) {
    _liveScoresSubscribers.push(handler);
  }
  if (_lastLiveScoresMatches !== null) {
    try { handler(_lastLiveScoresMatches, _lastLiveScoresHasLive); }
    catch (error) { console.error('[LiveScores] Subscriber replay error:', error); }
  }
}

const LIVE_SCORE_CACHE_KEY = 'pitchside_livescores_v5';
const LIVE_SCORE_FIREBASE_RETRY_MS = 1000;
const LIVE_SCORE_MAX_RETRIES = 30;

// ─────────────────────────────────────────────
// STATUS HELPERS
// ─────────────────────────────────────────────

function normalizeLiveScoreStatus(status) {
  if (!status) return 'NS';

  const value = String(status).trim().toLowerCase();

  // Already-normalized statuses
  const directMap = {
    'ns': 'NS',
    'not started': 'NS',
    'scheduled': 'NS',
    'upcoming': 'NS',

    'ft': 'FT',
    'finished': 'FT',
    'ended': 'FT',
    'full time': 'FT',

    'ht': 'HT',
    'half time': 'HT',
    'halftime': 'HT',
    'half-time': 'HT',

    'live': 'LIVE',
    'playing': 'LIVE',
    'in progress': 'LIVE',
    'progress': 'LIVE',

    '1h': '1H',
    '2h': '2H',
    'et': 'ET',
    'bt': 'BT',
    'p': 'P',
    'int': 'INT',

    'pst': 'PST',
    'postponed': 'PST',

    'canc': 'CANC',
    'cancelled': 'CANC',
    'canceled': 'CANC',

    'aet': 'AET',
    'pen': 'PEN',
  };

  if (directMap[value]) {
    return directMap[value];
  }

  if (
    value.includes('finished') ||
    value.includes('ended')
  ) {
    return 'FT';
  }

  if (
    value.includes('halftime') ||
    value.includes('half-time')
  ) {
    return 'HT';
  }

  if (
    value.includes('live') ||
    value.includes('playing') ||
    value.includes('progress')
  ) {
    return 'LIVE';
  }

  if (value.includes('postponed')) {
    return 'PST';
  }

  if (
    value.includes('cancelled') ||
    value.includes('canceled')
  ) {
    return 'CANC';
  }

  return 'NS';
}

// ─────────────────────────────────────────────
// FIRESTORE SUBSCRIPTION
// ─────────────────────────────────────────────

function _subscribeLiveScoresFirestore() {
  // Already connected
  if (_liveScoresUnsub) {
    return;
  }

  const fsApi = window._psFs;
  const db = window._psDb;

  // Firebase SDK isn't ready yet.
  // IMPORTANT: retry instead of permanently giving up.
  if (!fsApi || !db || !fsApi.onSnapshot) {
    if (_liveScoresRetryCount < LIVE_SCORE_MAX_RETRIES) {
      _liveScoresRetryCount++;

      clearTimeout(_liveScoresFirebaseRetry);

      _liveScoresFirebaseRetry = setTimeout(() => {
        _subscribeLiveScoresFirestore();
      }, LIVE_SCORE_FIREBASE_RETRY_MS);
    }

    return;
  }

  // Firebase is ready
  _liveScoresRetryCount = 0;

  clearTimeout(_liveScoresFirebaseRetry);
  _liveScoresFirebaseRetry = null;

  const { doc, onSnapshot } = fsApi;

  console.log(
    '[LiveScores] 🔥 Connecting to Firestore liveScores/current...'
  );

  _liveScoresUnsub = onSnapshot(
    doc(db, 'liveScores', 'current'),

    snapshot => {
      if (!snapshot.exists()) {
        console.warn(
          '[LiveScores] liveScores/current does not exist yet.'
        );
        // Resolve the "Loading…" spinner with an empty list instead of hanging forever.
        _lastLiveScoresMatches = [];
        _lastLiveScoresHasLive = false;
        _liveScoresSubscribers.forEach(cb => { try { cb([], false); } catch (e) {} });
        return;
      }

      const data = snapshot.data() || {};

      const matches = Array.isArray(data.matches)
        ? data.matches
        : [];

      console.log(
        `[LiveScores] 🔥 Firestore update: ${matches.length} matches`
      );

      // Remember this so any subscriber added later gets caught up
      // immediately instead of waiting for the next document change.
      _lastLiveScoresMatches = matches;
      _lastLiveScoresHasLive = Boolean(data.hasLive);

      // Send raw matches to every subscriber
      _liveScoresSubscribers.forEach(callback => {
        try {
          callback(
            matches,
            Boolean(data.hasLive)
          );
        } catch (error) {
          console.error(
            '[LiveScores] Subscriber error:',
            error
          );
        }
      });
    },

    error => {
      console.error(
        '[LiveScores] Firestore listener error:',
        error
      );

      // Allow reconnection
      _liveScoresUnsub = null;

      clearTimeout(_liveScoresFirebaseRetry);

      _liveScoresFirebaseRetry = setTimeout(() => {
        _subscribeLiveScoresFirestore();
      }, LIVE_SCORE_FIREBASE_RETRY_MS);
    }
  );
}

// ─────────────────────────────────────────────
// UNSUBSCRIBE
// ─────────────────────────────────────────────

function _unsubscribeLiveScoresFirestore() {
  if (_liveScoresUnsub) {
    try {
      _liveScoresUnsub();
    } catch (_) {}

    _liveScoresUnsub = null;
  }
}

// ─────────────────────────────────────────────
// INITIALIZE LIVE SCORES
// ─────────────────────────────────────────────

function initLiveScores() {
  if (currentPage === 'npfl') {
    return;
  }

  const wrap = document.getElementById('ls-wrap');

  if (wrap) {
    wrap.innerHTML = `
      <div class="ls-loading">
        <div class="spinner"></div>
        Loading today's matches…
      </div>
    `;
  }

  fetchLiveScores();
}

// ─────────────────────────────────────────────
// FETCH LIVE SCORES
// ─────────────────────────────────────────────

let liveScoresRefreshInterval = null;
let liveScoresLastUpdate = 0;

const LIVESCORE_REFRESH_INTERVAL = 300000;

function fetchLiveScores() {
  if (currentPage === 'npfl') {
    return;
  }

  // ───────────────────────────────────────────
  // 1. Load cached data immediately
  // ───────────────────────────────────────────

  const today =
    new Date().toISOString().split('T')[0];

  try {
    const cached = localStorage.getItem(
      LIVE_SCORE_CACHE_KEY
    );

    if (cached) {
      const parsed = JSON.parse(cached);

      if (
        parsed &&
        parsed.dateKey === today &&
        Array.isArray(parsed.data)
      ) {
        lsData = parsed.data;
        window.lsData = lsData; // see match-detail.js module note on why this mirror exists

        renderLiveScores(
          lsData,
          lsCurrentFilter
        );
      }
    }
  } catch (error) {
    console.warn(
      '[LiveScores] Cache read failed:',
      error
    );
  }

  // ───────────────────────────────────────────
  // 2. Receive Firestore data
  // ───────────────────────────────────────────

  const handler = (rawMatches, hasLive) => {
    if (!Array.isArray(rawMatches)) {
      rawMatches = [];
    }

    console.log(
      `[LiveScores] Processing ${rawMatches.length} matches`
    );

    const grouped = {};

    rawMatches.forEach(f => {
      if (!f) return;

      const fixture = f.fixture || {};
      const teams = f.teams || {};
      const goals = f.goals || {};
      const league = f.league || {};

      const fixtureId =
        fixture.id ??
        f.id;

      if (!fixtureId) {
        return;
      }

      const leagueId =
        league.id ??
        league.name ??
        'unknown';

      const leagueName =
        league.name ||
        'Football';

      const country =
        league.country ||
        'World';

      if (!grouped[leagueId]) {
        grouped[leagueId] = {
          league: leagueName,
          country: country,
          flag: countryFlag(country),
          matches: []
        };
      }

      // Normalize status
      const statusShort =
        normalizeLiveScoreStatus(
          fixture.status?.short ||
          fixture.status?.long ||
          f.status
        );

      const elapsed =
        fixture.status?.elapsed ??
        null;

      const fixtureDate =
        fixture.date ||
        f.date ||
        null;

      const isLive = [
        '1H',
        '2H',
        'ET',
        'BT',
        'P',
        'INT',
        'LIVE'
      ].includes(statusShort);

      let displayStatus = statusShort;

      if (isLive) {
        displayStatus =
          elapsed !== null &&
          elapsed !== undefined
            ? `${elapsed}'`
            : 'LIVE';
      } else if (
        statusShort === 'FT' ||
        statusShort === 'AET' ||
        statusShort === 'PEN'
      ) {
        displayStatus = 'FT';
      } else if (
        statusShort === 'NS'
      ) {
        displayStatus =
          fixtureDate
            ? new Date(fixtureDate)
                .toLocaleTimeString(
                  [],
                  {
                    hour: '2-digit',
                    minute: '2-digit'
                  }
                )
            : 'NS';
      }

      grouped[leagueId].matches.push({
        id: String(fixtureId),

        time: fixtureDate
          ? new Date(fixtureDate)
              .toLocaleTimeString(
                [],
                {
                  hour: '2-digit',
                  minute: '2-digit'
                }
              )
          : '--:--',

        status: displayStatus,

        statusShort: statusShort,

        home: {
          id:
            teams.home?.id ??
            null,

          name:
            teams.home?.name ||
            'Home',

          badge:
            teams.home?.logo ||
            '⚽'
        },

        away: {
          id:
            teams.away?.id ??
            null,

          name:
            teams.away?.name ||
            'Away',

          badge:
            teams.away?.logo ||
            '⚽'
        },

        scoreH:
          goals.home ??
          null,

        scoreA:
          goals.away ??
          null,

        minute: elapsed,

        isLive: isLive,

        fixtureDate: fixtureDate
      });
    });

    // Convert object to array
    lsData = Object.values(grouped);
    window.lsData = lsData; // see match-detail.js module note on why this mirror exists


    liveScoresLastUpdate = Date.now();

    // Save cache
    try {
      localStorage.setItem(
        LIVE_SCORE_CACHE_KEY,
        JSON.stringify({
          timestamp: Date.now(),
          dateKey: today,
          data: lsData,
          hasLive: Boolean(hasLive)
        })
      );
    } catch (error) {
      console.warn(
        '[LiveScores] Cache write failed:',
        error
      );
    }

    console.log(
      `[LiveScores] ✅ ${rawMatches.length} raw matches → ${lsData.length} leagues`
    );

    // Render immediately
    if (currentPage !== 'npfl') {
      renderLiveScores(
        lsData,
        lsCurrentFilter
      );
    }
  };

  // Avoid adding duplicate handlers on repeat visits to the Live page —
  // and immediately catch up on whatever data we already have instead of
  // waiting for the next Firestore write.
  if (!_mainListSubscribed) {
    _registerLiveScoresSubscriber(handler);
    _mainListSubscribed = true;
  } else {
    // Already subscribed from an earlier visit — the listener is still
    // registered, just replay the latest data so the page isn't stuck
    // showing stale/empty state from before this visit.
    if (_lastLiveScoresMatches !== null) handler(_lastLiveScoresMatches, _lastLiveScoresHasLive);
  }

  // Start/restart Firestore listener
  _subscribeLiveScoresFirestore();
}

// ─────────────────────────────────────────────
// BACKWARD-COMPATIBILITY REFRESH FUNCTIONS
// ─────────────────────────────────────────────

function startLiveScoresRefresh() {
  _subscribeLiveScoresFirestore();
}

function stopLiveScoresRefresh() {
  // Intentionally do not unsubscribe.
  // The ticker also uses the same Firestore feed.
  if (liveScoresRefreshInterval) {
    clearInterval(liveScoresRefreshInterval);
    liveScoresRefreshInterval = null;
  }
}

// ─────────────────────────────────────────────
// COUNTRY FLAGS
// ─────────────────────────────────────────────

function countryFlag(country) {
  const map = {
    'England': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    'Spain': '🇪🇸',
    'Germany': '🇩🇪',
    'Italy': '🇮🇹',
    'France': '🇫🇷',
    'Brazil': '🇧🇷',
    'Argentina': '🇦🇷',
    'Nigeria': '🇳🇬',
    'South Africa': '🇿🇦',
    'USA': '🇺🇸',
    'Portugal': '🇵🇹',
    'Netherlands': '🇳🇱',
    'Turkey': '🇹🇷',
    'Mexico': '🇲🇽',
    'Japan': '🇯🇵',
    'World': '🌍',
    'Africa': '🌍',
    'South America': '🌎',
    'Asia': '🌏',
    'Europe': '🇪🇺'
  };

  return map[country] || '🏳️';
}

// ─────────────────────────────────────────────
// FILTER
// ─────────────────────────────────────────────

function filterLive(filter, btn) {
  lsCurrentFilter = filter;

  document
    .querySelectorAll('.ls-pill')
    .forEach(p =>
      p.classList.remove('on')
    );

  if (btn) {
    btn.classList.add('on');
  }

  renderLiveScores(
    lsData,
    filter
  );
}

// ─────────────────────────────────────────────
// RENDER LIVE SCORES
// ─────────────────────────────────────────────

function renderLiveScores(groups, filter) {
  const wrap =
    document.getElementById('ls-wrap');

  if (!wrap) {
    return;
  }

  if (!Array.isArray(groups)) {
    groups = [];
  }

  let html = '';
  let totalShown = 0;

  groups.forEach(group => {
    if (!group || !Array.isArray(group.matches)) {
      return;
    }

    const filtered =
      group.matches.filter(match => {
        const status =
          normalizeLiveScoreStatus(
            match.statusShort ||
            match.status
          );

        if (filter === 'all') {
          return true;
        }

        if (filter === 'live') {
          return [
            '1H',
            '2H',
            'ET',
            'HT',
            'P',
            'INT',
            'LIVE'
          ].includes(status);
        }

        if (filter === 'finished') {
          return [
            'FT',
            'AET',
            'PEN'
          ].includes(status);
        }

        if (filter === 'upcoming') {
          return status === 'NS';
        }

        return true;
      });

    if (filtered.length === 0) {
      return;
    }

    totalShown += filtered.length;

    html += `
      <div class="ls-league-group">

        <div class="ls-league-hdr">
          <div class="ls-league-flag">
            ${group.flag || '🏳️'}
          </div>

          <div class="ls-league-info">
            <div class="ls-league-name">
              ${group.league || 'Football'}
            </div>

            <div class="ls-league-country">
              ${group.country || 'World'}
            </div>
          </div>
        </div>
    `;

    filtered.forEach(m => {
      const st =
        normalizeLiveScoreStatus(
          m.statusShort ||
          m.status
        );

      const isFT =
        ['FT', 'AET', 'PEN']
          .includes(st);

      const isNS =
        st === 'NS';

      const isLive =
        [
          '1H',
          '2H',
          'ET',
          'HT',
          'P',
          'INT',
          'LIVE'
        ].includes(st);

      const hasScore =
        m.scoreH !== null &&
        m.scoreH !== undefined &&
        m.scoreA !== null &&
        m.scoreA !== undefined;

      const homeWin =
        hasScore &&
        Number(m.scoreH) >
        Number(m.scoreA);

      const awayWin =
        hasScore &&
        Number(m.scoreA) >
        Number(m.scoreH);

      let timeCol = '';

      if (isLive) {
        const displayStatus =
          m.minute !== null &&
          m.minute !== undefined
            ? `${m.minute}'`
            : (
                st === 'HT'
                  ? 'HT'
                  : 'LIVE'
              );

        timeCol = `
          <span class="ls-live-dot"></span>
          <span class="ls-live-min">
            ${displayStatus}
          </span>
        `;
      } else if (isFT) {
        timeCol = `
          <span class="ls-finished">
            FT
          </span>
        `;
      } else if (st === 'PST') {
        timeCol = `
          <span class="ls-postponed">
            PST
          </span>
        `;
      } else if (st === 'CANC') {
        timeCol = `
          <span class="ls-postponed">
            CANC
          </span>
        `;
      } else {
        timeCol = `
          <span class="ls-time">
            ${m.time || '--:--'}
          </span>
        `;
      }

      const scoreDisp =
        hasScore
          ? `
            <div class="ls-score ${homeWin ? 'winner' : ''}">
              ${m.scoreH}
            </div>

            <div class="ls-score ${awayWin ? 'winner' : ''}">
              ${m.scoreA}
            </div>
          `
          : `
            <div
              class="ls-score"
              style="color:var(--text3)"
            >
              -
            </div>

            <div
              class="ls-score"
              style="color:var(--text3)"
            >
              -
            </div>
          `;

      const homeBadge =
        m.home?.badge &&
        String(m.home.badge).startsWith('http')
          ? `
            <img
              src="${m.home.badge}"
              style="
                width:16px;
                height:16px;
                object-fit:contain;
              "
              onerror="this.style.display='none'"
            >
          `
          : (
              m.home?.badge ||
              '⚽'
            );

      const awayBadge =
        m.away?.badge &&
        String(m.away.badge).startsWith('http')
          ? `
            <img
              src="${m.away.badge}"
              style="
                width:16px;
                height:16px;
                object-fit:contain;
              "
              onerror="this.style.display='none'"
            >
          `
          : (
              m.away?.badge ||
              '⚽'
            );

      const matchId =
        String(m.id || '');

      const homeName =
        m.home?.name ||
        'Home';

      const awayName =
        m.away?.name ||
        'Away';

      html += `
        <div
          class="ls-match"
          onclick="openMatchDetail(
            '${_esc(matchId)}',
            '${_esc(homeName + ' vs ' + awayName)}'
          )"
        >

          <div class="ls-time-col">
            ${timeCol}
          </div>

          <div class="ls-teams-col">

            <div class="ls-team-row">
              <div class="ls-team-badge">
                ${homeBadge}
              </div>

              <div
                class="ls-team-name ${homeWin ? 'winner' : ''}"
              >
                ${homeName}
              </div>
            </div>

            <div class="ls-team-row">
              <div class="ls-team-badge">
                ${awayBadge}
              </div>

              <div
                class="ls-team-name ${awayWin ? 'winner' : ''}"
              >
                ${awayName}
              </div>
            </div>

          </div>

          <div class="ls-scores-col">
            ${scoreDisp}
          </div>

        </div>
      `;
    });

    html += `
      </div>
    `;
  });

  if (totalShown === 0) {
    html = `
      <div
        class="ls-loading"
        style="color:var(--text3);"
      >
        <div style="font-size:32px;">
          ⚽
        </div>

        No matches for this filter
      </div>
    `;
  }

  wrap.innerHTML = html;
}

/* ═══════════════════════════════════════════
   VIDEO DATA SYSTEM
/* ═══════════════════════════════════════════
   VIDEO DATA — Firebase is the SINGLE SOURCE OF TRUTH
   VIDEOS array starts empty. The onSnapshot listener
   (activated after auth) is the ONLY thing that fills it.
   Your Python robot writes to 'highlights' in Firestore;
   onSnapshot fires instantly and updates every open feed.
═══════════════════════════════════════════ */
let VIDEOS = []; // starts empty — Firebase fills this
let _highlightlyVideos = []; // filled by Highlightly API or stays empty

// Active Firestore listener handle (so we can unsub on demand)
let _firestoreUnsubscribe = null;

/* ─────────────────────────────────────────
   MAP FIRESTORE DOCUMENT → VIDEOS OBJECT
   Handles both your Python robot's schema
   AND user-uploaded posts.
───────────────────────────────────────── */
// One mapping for a `posts` doc, used by profile + My Videos (the live feed
// listener uses the same shape).
function _psPostDocToVideo(docSnap) {
  const d = docSnap.data() || {};
  const ts = d.createdAt && d.createdAt.toDate ? d.createdAt.toDate() : null;
  const media = d.mediaUrl || d.src || d.embedUrl || '';
  return {
    id: 'fs_' + docSnap.id, firestoreId: docSnap.id,
    title: d.title || 'My PitchSide Moment', src: media, embedUrl: media, embed: '',
    thumbnail: d.thumbnail || media, mediaType: d.mediaType || 'video', isImage: d.mediaType === 'image',
    userPost: true, playerPost: d.playerPost || false,
    poster: d.poster || d.userName || 'PitchSide User', userId: d.userId || '', userName: d.userName || '',
    posterAvatar: d.posterAvatar || '', cat: d.cat || 'Trending', likes: d.likes || 0, comments: d.comments || 0,
    music: d.music || null, taggedMatch: d.taggedMatch || null,
    createdAt: ts || new Date(), _ts: ts ? ts.getTime() : 0,
    date: ts ? ts.toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : '',
  };
}

function _firestoreDocToVideo(docSnap) {
  const d  = docSnap.data();
  const id = docSnap.id; // ← CRITICAL: use Firestore document ID as videoId

  // Resolve media URL — try all known field names your robot may use
  const rawMediaUrl =
    d.mediaUrl   || d.video_url  || d.videoUrl  ||
    d.embedUrl   || d.embed_url  ||
    (d.youtubeId ? 'https://www.youtube.com/embed/' + d.youtubeId : '') ||
    d.url        || d.src        || '';

  // Apply Cloudinary auto-quality if applicable
  const mediaUrl = applyCloudinaryQuality(rawMediaUrl);

  // Thumbnail — try all known field names
  const thumbnail =
    applyCloudinaryQuality(
      d.thumbnail || d.thumbnail_url || d.thumbUrl ||
      d.image     || d.poster_url    || ''
    );

  // Embed HTML — some robots store an <iframe> string
  const embedHtml = d.embed || d.embedHtml || d.embed_html || '';
  const embedUrl  = d.embedUrl || d.embed_url || d.videoUrl || '';

  // Competition / category
  const competition = d.competition || d.league || d.source || 'Football';
  const cat         = d.cat || mapCompetitionToCategory(competition);

  // Dates — Firestore Timestamp or plain string
  let dateStr = 'Today';
  try {
    const ts = d.createdAt || d.date || d.publishedAt;
    if (ts && ts.toDate) {
      dateStr = ts.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } else if (ts) {
      dateStr = new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  } catch(_) {}

  let publishedMs = 0;
  try {
    const pts = d.publishedAt || d.createdAt || d.date;
    publishedMs = pts && pts.toDate ? pts.toDate().getTime() : (pts ? new Date(pts).getTime() : 0);
    if (!Number.isFinite(publishedMs)) publishedMs = 0;
  } catch (_) {}

  return {
    // Use Firestore doc ID directly for TikTok swipe logic
    id,
    firestoreId: id,
    videoId:     d.videoId || d.youtubeId || d.highlightId || (String(id).startsWith('yt_') ? id.replace('yt_', '') : id), // Map videoId for Highlights section

    title:       d.title       || d.teams  || d.matchTitle || 'Football Highlight',
    description: d.description || d.desc   || d.summary    || '',
    date:        dateStr,
    cat,
    competition,

    src:         mediaUrl,
    embed:       embedHtml,
    embedUrl:    embedUrl,
    thumbnail,

    poster:      d.poster      || d.posterHandle || d.userName
                   ? ('@' + (d.userName || d.poster || 'pitchside')
                         .replace(/\s+/g,'').toLowerCase().slice(0,15))
                   : '@pitchside_official',

    avatarSeed:  d.userId      || id,
    homeTeam:    d.homeTeam    || '',
    awayTeam:    d.awayTeam    || '',
    homeScore:   d.homeScore   ?? null,
    awayScore:   d.awayScore   ?? null,
    venue:       d.venue       || d.stadium || '',
    channel:     d.channel     || '',
    channelTitle: d.channelTitle || '',
    publishedMs,
    userId:      d.userId      || '',
    userName:    d.userName    || '',
    posterAvatar: d.posterAvatar || '',
    likes:       d.likes       || 0,
    comments:    d.comments    || 0,
    saved:       false,

    // Source flags — used by Verified Badge logic
    fromAPI:     d.fromAPI     || d.isOfficial || false,
    userPost:    d.userPost    || false,

    // Extra robot fields (pass through for AI insight etc.)
    taggedMatch: d.taggedMatch || null,
    music:       d.music       || null,
  };
}

/* ─────────────────────────────────────────
   COMPETITION → CATEGORY MAPPER (unchanged)
───────────────────────────────────────── */
function mapCompetitionToCategory(name = '') {
  const n = name.toLowerCase();
  if (n.includes('champions') || n.includes('ucl'))  return 'UCL';
  if (n.includes('premier')   || n.includes('epl'))  return 'PL';
  if (n.includes('nigeria')   || n.includes('npfl')) return 'NPFL';
  if (n.includes('bundesliga'))                       return 'Bundesliga';
  if (n.includes('la liga')   || n.includes('laliga')) return 'La Liga';
  if (n.includes('serie a'))                          return 'Serie A';
  if (n.includes('ligue'))                            return 'Ligue 1';
  if (n.includes('afcon')     || n.includes('africa')) return 'Africa';
  if (n.includes('world cup') || n.includes('fifa'))  return 'World Cup';
  return 'Highlights';
}

/* ─────────────────────────────────────────
   FIREBASE REAL-TIME LISTENER
   Called once auth is confirmed.
   Uses onSnapshot → instant updates when
   the Python robot writes to 'highlights'.
───────────────────────────────────────── */
function activateFirebaseListener() {
  // Prevent double-subscription
  if (_firestoreUnsubscribe) return;

  const fsApi = window._psFs;
  const db    = window._psDb;
  if (!fsApi || !db || !fsApi.onSnapshot) {
    console.warn('[PitchSide] Firestore not ready — retrying in 1s');
    if (!activateFirebaseListener._retryCount) activateFirebaseListener._retryCount = 0;
    activateFirebaseListener._retryCount++;
    if (activateFirebaseListener._retryCount > 8) {
      console.warn('[PitchSide] Firebase SDK never loaded — using fallback content');
      loadFallbackVideos();
      return;
    }
    setTimeout(activateFirebaseListener, 1000);
    return;
  }
  activateFirebaseListener._retryCount = 0;

  console.log('[PitchSide] 🔥 Activating Firebase real-time listeners…');
  showFirebaseFetchingState();

  const { collection, query, orderBy, limit, onSnapshot, getDocs, startAfter } = fsApi;
  const POSTS_PAGE_SIZE = 24;

  // ── Listener 1: highlights (YouTube bot videos) ──
  const q = query(
    collection(db, 'highlights'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );

  // ── Listener 2: posts (user-uploaded videos) ──
  const qPosts = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(POSTS_PAGE_SIZE)
  );

  let _firebaseHighlights = [];
  let _firebasePosts = [];
  let _firebasePostFirstPage = [];
  let _firebasePostOlderPages = [];
  let _postsPageCursor = null;
  let _hasMorePostPages = true;
  let _loadMorePostsPromise = null;

  let _mergeDebounce = null;
  let _firstMergeDone = false;

  function _mergeAndRefresh() {
    // Debounce: wait 300ms after last call before re-rendering
    // This stops the "resets 10 times" issue from rapid Firebase snapshots
    clearTimeout(_mergeDebounce);
    _mergeDebounce = setTimeout(() => {

      // Get ALL Firebase post IDs we already loaded
      const firebasePostIds = new Set(_firebasePosts.map(p => String(p.id)));

      // Keep local user posts that haven't appeared in Firebase yet
      // This prevents videos from disappearing after posting
      const localOnly = VIDEOS.filter(v =>
        v.userPost &&
        !firebasePostIds.has(String(v.id))
      );

      // Merge: API highlights + Firebase highlights + Firebase posts + local unsaved
      VIDEOS = [
        ..._highlightlyVideos,
        ..._firebaseHighlights,
        ..._firebasePosts,
        ...localOnly
      ].filter(v => !(v && v.playerPost));   // player posts are switched off
      window.VIDEOS = VIDEOS; // mirror for lazy-loaded modules (see match-detail.js header comment)

      console.log('[PitchSide] VIDEOS merged:', VIDEOS.length,
        '| highlights:', _firebaseHighlights.length,
        '| posts:', _firebasePosts.length,
        '| local:', localOnly.length
      );

      // Update the video lookup map so all videos are clickable
      if (!window._hlVideoMap) window._hlVideoMap = {};
      VIDEOS.forEach(v => {
        if (v && v.id) window._hlVideoMap[String(v.id)] = v;
      });

      refreshAllVideoGrids();

      if (VIDEOS.length === 0) loadFallbackVideos();
      _firstMergeDone = true;

    }, 300); // wait 300ms to batch rapid Firebase calls
  }

  window._psLoadMorePosts = async function() {
    if (_loadMorePostsPromise) return _loadMorePostsPromise;
    if (!_hasMorePostPages || !_postsPageCursor || !getDocs || !startAfter) {
      return { items: [], hasMore: false };
    }
    _loadMorePostsPromise = (async () => {
      const nextQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), startAfter(_postsPageCursor), limit(POSTS_PAGE_SIZE));
      const page = await getDocs(nextQuery);
      const docs = page.docs || [];
      if (docs.length) _postsPageCursor = docs[docs.length - 1];
      if (docs.length < POSTS_PAGE_SIZE) _hasMorePostPages = false;
      const existing = new Set([..._firebasePostFirstPage, ..._firebasePostOlderPages].map(v => String(v.id)));
      const added = docs.map(_psPostDocToVideo).filter(v => !existing.has(String(v.id)));
      _firebasePostOlderPages.push(...added);
      _firebasePosts = [..._firebasePostFirstPage, ..._firebasePostOlderPages];
      added.forEach(v => {
        if (!window._hlVideoMap) window._hlVideoMap = {};
        window._hlVideoMap[String(v.id)] = v;
      });
      if (added.length) _mergeAndRefresh();
      return { items: added, hasMore: _hasMorePostPages };
    })();
    try { return await _loadMorePostsPromise; }
    finally { _loadMorePostsPromise = null; }
  };

  // Subscribe to highlights
  _firestoreUnsubscribe = onSnapshot(q,
    (snapshot) => {
      console.log('[PitchSide] 🔥 highlights snapshot —', snapshot.docs.length, 'docs');
      _firebaseHighlights = snapshot.docs.map(_firestoreDocToVideo);
      _mergeAndRefresh();
    },
    (err) => {
      console.error('[PitchSide] highlights error:', err);
      if (VIDEOS.length === 0) loadFallbackVideos();
    }
  );

  // Subscribe to posts (user videos)
  const _postsUnsub = onSnapshot(qPosts,
    (snapshot) => {
      console.log('[PitchSide] 🔥 posts snapshot —', snapshot.docs.length, 'docs');
      _firebasePostFirstPage = snapshot.docs.map(_psPostDocToVideo);
      const firstIds = new Set(_firebasePostFirstPage.map(v => String(v.id)));
      _firebasePostOlderPages = _firebasePostOlderPages.filter(v => !firstIds.has(String(v.id)));
      _firebasePosts = [..._firebasePostFirstPage, ..._firebasePostOlderPages];
      if (!_firebasePostOlderPages.length) _postsPageCursor = snapshot.docs[snapshot.docs.length - 1] || null;
      if (!_firebasePostOlderPages.length) _hasMorePostPages = snapshot.docs.length === POSTS_PAGE_SIZE;
      _mergeAndRefresh();
    },
    (err) => {
      console.error('[PitchSide] posts error:', err);
    }
  );

  // Store both unsubscribe functions for cleanup
  const _origUnsub = _firestoreUnsubscribe;
  _firestoreUnsubscribe = () => { _origUnsub(); _postsUnsub(); };
}

/* ─────────────────────────────────────────
   REFRESH ALL GRIDS (unchanged signature,
   now driven by Firebase VIDEOS array)
───────────────────────────────────────── */
function refreshAllVideoGrids() {
  // Check if user has an active explore filter — preserve it; otherwise render all
  try {
    const activeExpPill = document.querySelector('#page-explore .pill.on');
    const onAttr = activeExpPill ? activeExpPill.getAttribute('onclick') : '';
    if (!onAttr || onAttr.includes("'all'")) {
      if (typeof _renderExploreAll === 'function') _renderExploreAll();
      else renderVideos('explore-grid', VIDEOS);
    }
    // else: a specific filter pill is active — leave the grid as-is
  } catch(e) {
    try { renderVideos('explore-grid', VIDEOS); } catch(e2){}
  }
  try { renderVideos('dash-grid', VIDEOS.slice(0, 4)); } catch(e){}
}

/* ─────────────────────────────────────────
   CHANGE 3: PROFESSIONAL FETCHING STATE
   Shown while waiting for Firebase's first
   onSnapshot response.
───────────────────────────────────────── */
function showFirebaseFetchingState() {
  const fetchHTML = `
    <div id="firebase-fetch-state" style="
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:52px 24px; text-align:center;
    ">
      <!-- Spinning football -->
      <div style="position:relative;width:72px;height:72px;margin-bottom:22px;">
        <div style="
          width:72px;height:72px;border-radius:50%;
          border:3px solid rgba(16,185,129,0.15);
          border-top-color:#10b981;
          animation:spin 0.9s linear infinite;
          position:absolute;inset:0;
        "></div>
        <div style="
          position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
          font-size:32px;
        ">⚽</div>
      </div>
      <div style="font-size:17px;font-weight:800;color:var(--text);margin-bottom:8px;letter-spacing:-.01em;">
        📡 PitchSide is scanning the globe for goals...
      </div>
      <div style="font-size:13px;color:var(--text3);max-width:240px;line-height:1.6;">
        hang tight!
      </div>
      <!-- Pulsing dots -->
      <div style="display:flex;gap:6px;margin-top:20px;">
        <div style="width:7px;height:7px;background:#10b981;border-radius:50%;animation:aiDot 1.2s ease-in-out infinite;"></div>
        <div style="width:7px;height:7px;background:#10b981;border-radius:50%;animation:aiDot 1.2s ease-in-out .2s infinite;"></div>
        <div style="width:7px;height:7px;background:#10b981;border-radius:50%;animation:aiDot 1.2s ease-in-out .4s infinite;"></div>
      </div>
    </div>`;
  ['home-grid','explore-grid','dash-grid'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = fetchHTML;
  });
}

/* Skeleton cards — used while paginating or refreshing */
function showFeedSkeleton() {
  const skeletonCard = () => `
    <div style="background:var(--bg2);border-radius:12px;overflow:hidden;border:1px solid var(--border);animation:pulse 1.5s infinite;">
      <div style="aspect-ratio:16/9;background:var(--bg3);"></div>
      <div style="padding:13px;">
        <div style="height:14px;background:var(--bg3);border-radius:6px;margin-bottom:8px;"></div>
        <div style="height:12px;background:var(--bg3);border-radius:6px;width:60%;"></div>
      </div>
    </div>`;
  ['home-grid','explore-grid','dash-grid'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = Array(4).fill(0).map(skeletonCard).join('');
  });
}

function showVideoFeedError(reason) {
  const errorHTML = `
    <div style="text-align:center;padding:48px 24px;color:var(--text2);">
      <div style="font-size:48px;margin-bottom:14px;">📡</div>
      <div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:6px;">Feed temporarily unavailable</div>
      <div style="font-size:13px;color:var(--text3);margin-bottom:20px;">
        Waiting for Firebase connection…<br>
        <span style="font-size:11px;opacity:.6;">${reason || ''}</span>
      </div>
      <button onclick="activateFirebaseListener()"
        style="padding:10px 24px;background:var(--blue);color:#fff;border:none;border-radius:10px;
               font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif;cursor:pointer;">
        🔄 Reconnect
      </button>
    </div>`;
  ['home-grid','explore-grid','dash-grid'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = errorHTML;
  });
}

/* ═══════════════════════════════════════════
   FALLBACK DEMO CONTENT (shown when Firebase/API unavailable)
═══════════════════════════════════════════ */
function loadFallbackVideos() {
  // Firebase bot already filled the highlights collection.
  // onSnapshot will populate VIDEOS automatically — just show loader.
  if (VIDEOS.length > 0) return;
  showFirebaseFetchingState();
}

/* ═══════════════════════════════════════════
   VIDEO GRID RENDERING
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   TICKER — filled exclusively by live API.
   Stays empty until fetchLiveScores() responds.
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   MATCH DETAILS — loaded on demand from the
   live API when a user taps a match row.
═══════════════════════════════════════════ */
const MATCH_DETAILS = {}; // populated by live API only

/* ═══════════════════════════════════════════
   TEAM & LEAGUE DATA
═══════════════════════════════════════════ */
const ALL_TEAMS = [
  // England
  {name:'Arsenal',         icon:'🔴', group:'Premier League'},
  {name:'Chelsea',         icon:'🔵', group:'Premier League'},
  {name:'Liverpool',       icon:'🔴', group:'Premier League'},
  {name:'Man City',        icon:'🩵', group:'Premier League'},
  {name:'Man United',      icon:'🔴', group:'Premier League'},
  {name:'Newcastle',       icon:'⚫', group:'Premier League'},
  {name:'Spurs',           icon:'⚪', group:'Premier League'},
  {name:'Aston Villa',     icon:'🟣', group:'Premier League'},
  {name:'Brighton',        icon:'🔵', group:'Premier League'},
  {name:'West Ham',        icon:'🔵', group:'Premier League'},
  // Spain
  {name:'Real Madrid',     icon:'⚪', group:'La Liga'},
  {name:'Barcelona',       icon:'🔵', group:'La Liga'},
  {name:'Atlético Madrid', icon:'🔴', group:'La Liga'},
  {name:'Sevilla',         icon:'⚪', group:'La Liga'},
  {name:'Villarreal',      icon:'🟡', group:'La Liga'},
  {name:'Athletic Bilbao', icon:'🔴', group:'La Liga'},
  {name:'Real Sociedad',   icon:'🔵', group:'La Liga'},
  // Germany
  {name:'Bayern Munich',   icon:'🔴', group:'Bundesliga'},
  {name:'Borussia Dortmund',icon:'🟡',group:'Bundesliga'},
  {name:'Bayer Leverkusen',icon:'🔴', group:'Bundesliga'},
  {name:'RB Leipzig',      icon:'🔴', group:'Bundesliga'},
  {name:'Eintracht Frankfurt',icon:'⚫',group:'Bundesliga'},
  // Italy
  {name:'Juventus',        icon:'⚫', group:'Serie A'},
  {name:'AC Milan',        icon:'🔴', group:'Serie A'},
  {name:'Inter Milan',     icon:'🔵', group:'Serie A'},
  {name:'Napoli',          icon:'🩵', group:'Serie A'},
  {name:'AS Roma',         icon:'🟡', group:'Serie A'},
  {name:'Lazio',           icon:'🩵', group:'Serie A'},
  // France
  {name:'PSG',             icon:'🔵', group:'Ligue 1'},
  {name:'Marseille',       icon:'🩵', group:'Ligue 1'},
  {name:'Monaco',          icon:'🔴', group:'Ligue 1'},
  {name:'Lyon',            icon:'🔴', group:'Ligue 1'},
  // Portugal
  {name:'Benfica',         icon:'🔴', group:'Primeira Liga'},
  {name:'Porto',           icon:'🔵', group:'Primeira Liga'},
  {name:'Sporting CP',     icon:'🟢', group:'Primeira Liga'},
  // Netherlands
  {name:'Ajax',            icon:'🔴', group:'Eredivisie'},
  {name:'PSV Eindhoven',   icon:'🔴', group:'Eredivisie'},
  {name:'Feyenoord',       icon:'🔴', group:'Eredivisie'},
  // Africa & Others
  {name:'Al-Ahly',         icon:'🔴', group:'CAF'},
  {name:'Zamalek',         icon:'⚪', group:'CAF'},
  {name:'Mamelodi Sundowns',icon:'🟡',group:'CAF'},
  {name:'Raja Casablanca', icon:'🟢', group:'CAF'},
  {name:'Wydad Casablanca',icon:'🔴', group:'CAF'},
];

const ALL_LEAGUES = [
  // Europe – Top 5
  {name:'Premier League',      icon:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', group:'Europe', checked:true},
  {name:'La Liga',             icon:'🇪🇸', group:'Europe', checked:true},
  {name:'Champions League',    icon:'⭐', group:'Europe', checked:true},
  {name:'Bundesliga',          icon:'🇩🇪', group:'Europe'},
  {name:'Serie A',             icon:'🇮🇹', group:'Europe'},
  {name:'Ligue 1',             icon:'🇫🇷', group:'Europe'},
  // Europe – Other
  {name:'Europa League',       icon:'🟠', group:'Europe'},
  {name:'Conference League',   icon:'🟢', group:'Europe'},
  {name:'Eredivisie',          icon:'🇳🇱', group:'Europe'},
  {name:'Primeira Liga',       icon:'🇵🇹', group:'Europe'},
  {name:'Scottish Premiership',icon:'🏴󠁧󠁢󠁳󠁣󠁴󠁿', group:'Europe'},
  {name:'Super Lig',           icon:'🇹🇷', group:'Europe'},
  // Americas
  {name:'MLS',                 icon:'🇺🇸', group:'Americas'},
  {name:'Copa Libertadores',   icon:'🌎', group:'Americas'},
  {name:'Brasileirão',         icon:'🇧🇷', group:'Americas'},
  {name:'Liga MX',             icon:'🇲🇽', group:'Americas'},
  {name:'Argentine Primera',   icon:'🇦🇷', group:'Americas'},
  // Africa
  {name:'CAF Champions League',icon:'🌍', group:'Africa'},
  {name:'NPFL (Nigeria)',      icon:'🇳🇬', group:'Africa'},
  {name:'ABSA Prem (SA)',      icon:'🇿🇦', group:'Africa'},
  {name:'Ethiopian Prem',      icon:'🇪🇹', group:'Africa'},
  {name:'CAF Confederation',   icon:'🏆', group:'Africa'},
  // Asia & Rest
  {name:'AFC Champions League',icon:'🌏', group:'Asia'},
  {name:'Saudi Pro League',    icon:'🇸🇦', group:'Asia'},
  {name:'J-League',            icon:'🇯🇵', group:'Asia'},
  {name:'A-League',            icon:'🇦🇺', group:'Asia'},
  // International
  {name:'FIFA World Cup',      icon:'🏆', group:'International'},
  {name:'AFCON',               icon:'🌍', group:'International'},
  {name:'UEFA Nations League', icon:'🇪🇺', group:'International'},
  {name:'CONCACAF Gold Cup',   icon:'🌎', group:'International'},
];

const CHECK_SVG = `<svg width="10" height="10" stroke="white" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`;

// Track selections in Sets
const selectedTeams   = new Set();
const selectedLeagues = new Set();

function renderSelectionList(containerId, items, selectedSet) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Group items
  const groups = {};
  items.forEach(item => {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push(item);
  });

  let html = '';
  Object.entries(groups).forEach(([groupName, groupItems]) => {
    html += `<div style="padding:8px 16px 4px; font-size:10px; font-weight:700; letter-spacing:.08em; color:var(--text3); background:var(--bg); text-transform:uppercase;">${groupName}</div>`;
    groupItems.forEach(item => {
      const checked = selectedSet.has(item.name);
      html += `
        <div class="sel-item" onclick="toggleSelData(this,'${item.name.replace(/'/g,"\\'")}',${containerId === 'team-list' ? 'selectedTeams' : 'selectedLeagues'})">
          <div class="sel-item-icon">${item.icon}</div>
          <div class="sel-item-name">${item.name}</div>
          <div class="sel-check ${checked ? 'checked' : ''}">${CHECK_SVG}</div>
        </div>`;
    });
  });

  container.innerHTML = html;
}

function toggleSelData(el, name, setRef) {
  const check = el.querySelector('.sel-check');
  check.classList.toggle('checked');
  const on = check.classList.contains('checked');
  if (on) setRef.add(name); else setRef.delete(name);
  showToast(on ? `Following ${name} ✓` : `Unfollowed ${name}`);
  updateProfileStats();
  _saveSelections();
}

// Persists your Team/League picks to Firestore so they survive a reload —
// previously these only lived in an in-memory Set and reset to the
// hardcoded defaults every time the app reopened.
let _saveSelectionsTimer = null;
function _saveSelections() {
  clearTimeout(_saveSelectionsTimer);
  _saveSelectionsTimer = setTimeout(async () => {
    const _cu = window._psCurrentUser;
    const { doc, setDoc, db } = window._psFs || {};
    if (!_cu || !doc || !setDoc || !db) return;
    try {
      await setDoc(doc(db, 'users', _cu.uid), {
        myTeams: Array.from(selectedTeams),
        myLeagues: Array.from(selectedLeagues),
      }, { merge: true });
    } catch (e) {
      console.warn('[Dashboard] saving team/league picks failed:', e);
      showToast('⚠️ Could not save your picks — check your connection');
    }
  }, 600); // debounce so rapid taps don't fire a write per tap
}

/* ═══════════════════════════════════════════
   SAVED HIGHLIGHTS (persisted in memory)
═══════════════════════════════════════════ */
let savedHighlights = new Set();

function renderSavedPanel() {
  const container = document.getElementById('saved-highlights-list');
  if (!container) return;
  const saved = VIDEOS.filter(v => savedHighlights.has(String(v.id)));
  if (saved.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🎬</div>No saved highlights yet.<br>Tap the bookmark on any video.</div>`;
  } else {
    container.innerHTML = saved.map(v => `
      <div class="sel-item" onclick="openVideoOverlay('${_esc(String(v.id))}')">
        <div class="sel-item-icon">▶️</div>
        <div class="sel-item-name">${_h(v.title)}</div>
        <div style="font-size:11px;color:var(--text3);">${v.date}</div>
      </div>
    `).join('');
  }
}

/* ═══════════════════════════════════════════
   PAGE NAVIGATION
═══════════════════════════════════════════ */
// Track the active page so live-score functions can guard themselves
let currentPage = 'explore';

function switchPage(pageId, navEl) {
  if (pageId === 'profile' && !psRequireLogin('Sign in to see your profile')) return;
  currentPage = pageId;
  if (pageId !== 'explore') { try { _exAutoStop(); } catch (e) {} }
  if (pageId === 'settings') { try { psSyncSettingsUI(); } catch (e) {} }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + pageId).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (navEl) navEl.classList.add('active');
  document.getElementById('page-' + pageId).scrollTop = 0;
  if (pageId === 'live') {
    initLiveScores();
    startLiveScoresRefresh();
  } else {
    stopLiveScoresRefresh();
  }
  // NPFL page: render its own isolated Firestore data — never touches the global API
  if (pageId === 'npfl') {
    initNpfl();
  }
  // Highlights lazy-load (was previously in a broken DOMContentLoaded override)
  if (pageId === 'highlights' && _sbAllVideos.length === 0) {
    loadSBHighlights('all');
  }
  if (pageId === 'explore') {
    initExplore();
  }
  // PitchSide AI: lazy-load the module and pre-populate suggestion chips
  // the moment the user opens this tab, same pattern as NPFL/Highlights
  // above. (Previously this ran once, eagerly, at app startup — now
  // deferred to here, which is also strictly better: chips render fresh
  // right when they're about to be seen instead of possibly minutes
  // before.)
  if (pageId === 'ai') {
    _loadPitchsideAiModule().then(mod => mod.renderAiChips());
  }
}

function initExplore() {
  // Ensure video listener is active
  if (typeof activateFirebaseListener === 'function') {
    activateFirebaseListener();
  }
  // Ensure news listener is active (Explore mixed feed needs news)
  if (typeof initNews === 'function') {
    initNews();
  }
  // Trigger initial render if data exists
  if (typeof _renderExploreAll === 'function') {
    _renderExploreAll();
  }
}

/* ═══════════════════════════════════════════
   TICKER — reads the same shared Firestore feed as Live Scores.
   Previously polled Highlightly directly every 20 seconds, per user,
   unconditionally — that alone was ~4,320 requests/day for a SINGLE user,
   which would have blown the entire daily budget almost by itself once
   there was real traffic. Now it just listens to what the bot already wrote.
═══════════════════════════════════════════ */

let _tickerSubscribed = false;

function initTicker() {
  // Start empty — show a waiting state while Firestore connects
  renderTicker([]);

  const handler = (rawMatches) => {
    if (!Array.isArray(rawMatches)) { renderTicker([]); return; }
    const matches = rawMatches.slice(0, 6).map(f => {
      const fixture = f.fixture || {};
      const teams = f.teams || {};
      const goals = f.goals || {};
      const status = normalizeLiveScoreStatus(fixture.status?.short || fixture.status?.long);
      return {
        home: teams.home?.name || 'Home',
        away: teams.away?.name || 'Away',
        score: `${goals.home ?? '-'} - ${goals.away ?? '-'}`,
        status: ['1H','2H','ET','BT','P','INT','LIVE'].includes(status) ? 'LIVE' : status,
        matchId: String(fixture.id || ''),
        minute: fixture.status?.elapsed ?? null,
      };
    });
    renderTicker(matches);
  };

  if (!_tickerSubscribed) {
    _registerLiveScoresSubscriber(handler);
    _tickerSubscribed = true;
  }
  _subscribeLiveScoresFirestore();
}

function startTickerRefresh() {
  // No-op — Firestore pushes updates automatically now, nothing to poll.
}

function stopTickerRefresh() {
  // Left as a safe no-op for existing callers; the shared Firestore
  // subscription stays alive since Live Scores may still need it.
}

function renderTicker(matches) {
  const container = document.getElementById('ticker-row');
  if (!container) return;
  container.innerHTML = matches.map(m => {
    const st = m.status || 'NS';
    const isLive = ['1H','2H','ET','HT','P','INT','LIVE'].includes(st);
    const isHT   = st === 'HT';
    const active = isLive;
    const displayStatus = isLive && m.minute ? `${m.minute}'` : (isHT ? 'HT' : st);
    return `
      <div class="t-card" onclick="openMatchDetail('${m.matchId}', '${m.home} vs ${m.away}')">
        <div class="t-teams"><div>${m.home}</div><div>${m.away}</div></div>
        <div class="t-score">${m.score}</div>
        <div class="t-live" style="background:${active ? '#10b981' : '#333'}; color:${active ? '#fff' : '#999'};">
          ${displayStatus}
        </div>
      </div>`;
  }).join('');
}

function formatCount(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n/1000000).toFixed(1).replace('.0','') + 'M';
  if (n >= 1000) return (n/1000).toFixed(1).replace('.0','') + 'K';
  return String(n);
}

/* ═══════════════════════════════════════════
   VIDEO GRID RENDERING — Discover/TikTok Hybrid
═══════════════════════════════════════════ */
/* ── FEATURE 5: Cloudinary Auto-Quality URL helper ── */
function applyCloudinaryQuality(url) {
  if (!url || typeof url !== 'string') return url;
  // Only transform URLs that go through Cloudinary
  if (!url.includes('res.cloudinary.com') && !url.includes('cloudinary.com/djqxj5twp')) return url;
  try {
    // Insert f_auto,q_auto into the upload transformation slot
    return url.replace(/(\/upload\/)/, '$1f_auto,q_auto/');
  } catch(e) { return url; }
}

/* ── FEATURE 1: Source type badge HTML ── */
function _sourceBadge(v) {
  // Player behind the scenes
  if (v.playerPost) {
    return `<span class="player-post-badge">⭐ Player</span>`;
  }
  // Fan upload
  if (v.userPost) {
    return `<span class="user-post-badge">👤 Fan Post</span>`;
  }
  // Official highlight from Highlightly API or robot pipeline
  if (v.fromAPI || (v.competition && !v.userPost && !v.playerPost)) {
    return `<span class="verified-badge">
      <svg fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
      OFFICIAL
    </span>`;
  }
  return '';
}

function renderVideos(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!data || !data.length) {
    showFirebaseFetchingState();
    return;
  }

  container.innerHTML = data.map(v => {
    const isSaved = savedHighlights.has(String(v.id));
    const hasThumbnail = v.thumbnail && v.thumbnail.length > 10;
    // FEATURE 5: Apply Cloudinary auto-quality to thumbnail URL
    const thumbUrl = applyCloudinaryQuality(v.thumbnail || '');
    const compBadge = v.competition ? `<span style="background:rgba(16,185,129,0.15);color:#10b981;border-radius:10px;padding:2px 7px;font-size:9px;font-weight:700;letter-spacing:.04em;">${v.competition.toUpperCase().slice(0,18)}</span>` : '';
    const catColors = {
      'UCL':'#3b82f6','PL':'#6366f1','NPFL':'#16a34a','Trending':'#f43f5e',
      'Nigeria':'#16a34a','Africa':'#f59e0b','La Liga':'#ef4444','Bundesliga':'#eab308',
    };
    const catColor = catColors[v.cat] || '#10b981';
    // FEATURE 1: source type badge
    const sourceBadge = _sourceBadge(v);
    // FEATURE 3: AI insight overlay — description text is v.description or v.title as fallback
    const aiDescription = v.description || v.title || '';
    // Demo card: uses gradient bg + emoji, tapping opens YouTube search
    const isDemoCard = v.id && String(v.id).startsWith('demo');
    const gradA = v.gradientA || '#0f172a';
    const gradB = v.gradientB || '#1e293b';
    const cardClick = `onclick="openHlPlayerById('${v.id}')"`;

    return `
    <div class="vcard" id="vcard-${v.id}" data-videoid="${v.id}" style="position:relative;" ${cardClick}>
      <!-- FEATURE 2 (Lazy Loading): Thumbnail always visible; embed slot overlays it when Intersection Observer fires -->
      <div class="vthumb" style="position:relative;" id="vcard-thumb-${v.id}">
        ${isDemoCard
          ? `<div style="width:100%;height:100%;background:linear-gradient(135deg,${gradA},${gradB});display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
               <div style="font-size:52px;filter:drop-shadow(0 2px 8px rgba(0,0,0,0.5));">${v.emoji || getCatEmoji(v.cat)}</div>
               <div style="background:rgba(16,185,129,0.9);border-radius:50%;width:52px;height:52px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(16,185,129,0.5);">
                 <svg width="22" height="22" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
               </div>
             </div>`
          : hasThumbnail
            ? `<img src="${_h(thumbUrl)}" alt="${_h(v.title)}" loading="lazy"
                 style="width:100%;height:100%;object-fit:cover;display:block;"
                 onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
               <div class="vthumb-ph" style="background:linear-gradient(135deg,#0f172a,#1e293b);display:none;">`
            : `<div class="vthumb-ph" style="background:linear-gradient(135deg,#0f172a,#1e293b);">`
        }
        ${!isDemoCard ? `
          <div style="font-size:32px;margin-bottom:6px;">${v.emoji || getCatEmoji(v.cat)}</div>
          <div class="play-btn">
            <svg width="22" height="22" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>` : ''}
        <!-- Embed slot: ONLY loaded when card crosses 60% viewport (lazy loading) -->
        <div id="vcard-embed-${v.id}" style="display:none;position:absolute;inset:0;width:100%;height:100%;background:#000;overflow:hidden;"></div>
        <!-- Competition label top-left -->
        <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);border-radius:8px;padding:3px 8px;font-size:9px;font-weight:700;color:#fff;letter-spacing:.04em;z-index:5;">${v.competition || v.cat}</div>
        <!-- FEATURE 1: Official Verified badge top-right (only for official highlights) -->
        ${(v.fromAPI || (v.competition && !v.userPost)) ? `<div style="position:absolute;top:8px;right:8px;z-index:6;"><span class="verified-badge"><svg width="9" height="9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg> OFFICIAL</span></div>` : ''}
        <!-- YouTube end-screen blocker -->
        <div style="position:absolute;bottom:0;left:0;right:0;height:28%;z-index:10;pointer-events:auto;background:transparent;" id="vcard-blocker-${v.id}"></div>
        <!-- FEATURE 3: AI Insight Overlay (glass morphism, hidden by default) -->
        <div class="ai-insight-overlay" id="ai-overlay-${v.id}">
          <div class="ai-insight-header">
            <div class="ai-insight-title">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 5v6m0 2v2"/></svg>
              AI ANALYSIS
            </div>
            <button class="ai-insight-close" onclick="event.stopPropagation();closeAiInsight('${v.id}')">✕</button>
          </div>
          <div class="ai-insight-text" id="ai-insight-text-${v.id}">
            <div class="ai-insight-loader" id="ai-insight-loader-${v.id}">
              <div class="ai-insight-dots"><span></span><span></span><span></span></div>
              <span>Analysing highlight…</span>
            </div>
          </div>
        </div>
      </div>
      <div class="vinfo" style="padding:10px 12px 12px;">
        <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;">
          <div ${(v.userPost && v.userId) ? `data-av-uid="${_h(v.userId)}"` : ''} style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,${catColor},${catColor}aa);display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;overflow:hidden;">
            ${(v.userPost && v.userId) ? _h(_ffAvatarInitial(v.userName || v.poster)) : getCatEmoji(v.cat)}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;margin-bottom:2px;flex-wrap:wrap;">
              <div class="vtitle" style="font-size:13px;line-height:1.35;margin-bottom:0;">${_h(v.title)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="font-size:11px;color:var(--text3);"><span ${(v.userPost && v.userId) ? `data-hdl-uid="${_h(v.userId)}"` : ''}>${(v.userPost && v.userId) ? '@fan' : (v.poster || '@pitchside')}</span> · ${v.date}</span>
              ${sourceBadge}
            </div>
          </div>
          <div data-vid="${_h(String(v.id))}" onclick="event.stopPropagation();toggleSaveVideo(this.dataset.vid,this)"
               style="font-size:16px;cursor:pointer;flex-shrink:0;padding:2px;color:${isSaved?'#10b981':'var(--text3)'};"
               title="${isSaved?'Saved':'Save'}">🔖</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${compBadge}
          <!-- FEATURE 3: AI Analysis button -->
          <button class="ai-analysis-btn" onclick="event.stopPropagation();openAiInsight('${v.id}','${escapeAttr(aiDescription)}')">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 5v6m0 2v2"/></svg>
            AI Analysis
          </button>
          <span style="font-size:11px;color:var(--text3);margin-left:auto;">❤️ <span data-likes-for="${_h(String(v.id))}">${formatCount(psLikeCount(v))}</span></span>
          <span style="font-size:11px;color:var(--text3);">💬 ${formatCount(v.comments||0)}</span>
        </div>
      </div>
    </div>`;
  }).join('');

  // FEATURE 2: Kick off IntersectionObserver (lazy loading) — only loads video when card is 60% visible
  requestAnimationFrame(() => _startScrollObserver());
  try { _psHydrateAvatars(container); } catch (e) {}
}

/* ── Escape helper for data attributes ── */
function escapeAttr(str) {
  return _h(str);
}

/* ═══════════════════════════════════════════
   PITCHSIDE AI — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// All six functions below are called via STATIC onclick/onchange
// attributes already sitting in index.html (the AI tab's chat UI, and
// every video card's insight button's dynamically-built onclick string)
// — unlike war-room.js, none of this module's own generated HTML is
// involved in reaching these, so every one of them needs to exist
// synchronously from page load, not just after first use. Same
// permanent-stub reasoning as match-detail.js.
let _pitchsideAiModulePromise = null;
function _loadPitchsideAiModule() {
  if (!_pitchsideAiModulePromise) {
    _pitchsideAiModulePromise = import('./pitchside-ai.js');
  }
  return _pitchsideAiModulePromise;
}
window.openAiInsight = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.openAiInsight(...args));
};
window.closeAiInsight = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.closeAiInsight(...args));
};
window.sendAiMessage = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.sendAiMessage(...args));
};
window.aiTriggerFile = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.aiTriggerFile(...args));
};
window.aiToggleAttachMenu = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.aiToggleAttachMenu(...args));
};
window.aiHandleFileSelect = function (...args) {
  return _loadPitchsideAiModule().then(mod => mod.aiHandleFileSelect(...args));
};

function getCatEmoji(cat) {
  const map = { 'UCL':'⭐','PL':'🏴󠁧󠁢󠁥󠁮󠁧󠁿','NPFL':'🇳🇬','Trending':'🔥','Nigeria':'🦅',
    'Africa':'🌍','La Liga':'🇪🇸','Bundesliga':'🇩🇪','Serie A':'🇮🇹','Highlights':'🎬',
    'Skills':'👟','Analysis':'🧠','World Cup':'🏆','Ligue 1':'🇫🇷','AFCON':'🌍' };
  return map[cat] || '⚽';
}

/* ═══════════════════════════════════════════
   VIDEO PLAYBACK — Auto-play on scroll (Google style)
   Video loads & plays when card scrolls into view,
   pauses & unloads when it scrolls out.
═══════════════════════════════════════════ */
let currentVideoId = null;
let _scrollObserver = null;

function _startScrollObserver() {
  try { if (typeof _psHydrateAvatars === 'function') _psHydrateAvatars(document.getElementById('explore-grid') || document); } catch (e) {}
  // Disconnect existing observer if any
  if (_scrollObserver) {
    _scrollObserver.disconnect();
    _scrollObserver = null;
  }

  // Get all video cards
  var cards = document.querySelectorAll('.vcard[data-videoid]');
  
  for (var i = 0; i < cards.length; i++) {
    var card = cards[i];
    
    // Remove any existing click handlers to prevent duplicates
    if (card._myClickHandler) {
      card.removeEventListener('click', card._myClickHandler);
    }
    
    // Create new click handler
    card._myClickHandler = function(e) {
      // Don't trigger if clicking on AI buttons or insight overlay
      if (e.target.closest('.ai-analysis-btn') || e.target.closest('.ai-insight-overlay')) {
        return;
      }
      var vid = this.dataset.videoid;
      if (vid) {
        openHlPlayerById(String(vid));
      }
    };
    
    card.addEventListener('click', card._myClickHandler);
  }
  
  // Disable any autoplay observer that might be playing videos
  if (window._videoObserver) {
    window._videoObserver.disconnect();
    window._videoObserver = null;
  }
  try { psInitExploreAutoplay(); } catch (e) {}
  try { psHydrateLikeCounts(); } catch (e) {}
}

function _playInCard(videoId) {
  const vid = String(videoId);
  if (String(currentVideoId) === vid) return; // already playing
  if (currentVideoId !== null) _stopInCard(currentVideoId);

  const v = VIDEOS.find(x => String(x.id) === vid);
  if (!v) return;
  currentVideoId = v.id;
  window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)

  const embedSlot = document.getElementById('vcard-embed-' + v.id);
  if (!embedSlot) return;

  embedSlot.style.display = 'block';
  renderVideoEmbed(v);
  applyMuteState();
  // Show the global speaker button whenever a video is active
  const spkBtn = document.getElementById('tt-speaker-btn');
  if (spkBtn) spkBtn.style.display = 'flex';
}

function _stopInCard(videoId) {
  if (String(currentVideoId) === String(videoId)) {
    currentVideoId = null;
    window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)
    // Hide speaker button when nothing is playing
    const spkBtn = document.getElementById('tt-speaker-btn');
    if (spkBtn) spkBtn.style.display = 'none';
  }
  const embedSlot = document.getElementById('vcard-embed-' + videoId);
  if (!embedSlot) return;
  const vid = embedSlot.querySelector('video');
  if (vid) { try { vid.pause(); } catch(e){} }
  embedSlot.innerHTML = '';
  embedSlot.style.display = 'none';
}

// openVideoOverlay now opens the full hl player overlay
function openVideoOverlay(videoId) { openHlPlayerById(String(videoId)); }
function closeVideoOverlay() {
  if (currentVideoId !== null) _stopInCard(currentVideoId);
}

function renderVideoEmbed(v) {
  const container = document.getElementById('vcard-embed-' + v.id)
                 || document.getElementById('video-embed-container');
  if (!container) return;

  // Clear previous content and stop any playing video
  const oldVid = container.querySelector('video');
  if (oldVid) { try { oldVid.pause(); } catch(e){} }
  container.innerHTML = '';

  // ── Clip constants: skip first 20s, stop 20s before end ──
  const CLIP_START = 20;   // seconds to skip at the start
  const CLIP_END   = 20;   // seconds to trim from the end

  // ── Helper: suppress YouTube end-screen "more videos" and clean up embed URL ──
  function cleanEmbedUrl(url) {
    if (!url) return url;
    try {
      const u = new URL(url, location.href);
      // Detect YouTube embed URLs
      if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
        u.searchParams.set('rel', '0');           // no related videos at end
        u.searchParams.set('modestbranding', '1'); // minimal YouTube branding
        u.searchParams.set('iv_load_policy', '3'); // no annotations
        u.searchParams.set('disablekb', '1');      // no keyboard shortcuts
        u.searchParams.set('fs', '0');             // hide fullscreen button
        u.searchParams.set('playsinline', '1');    // stay inline on iOS
      }
      return u.toString();
    } catch(e) { return url; }
  }

  // ── Helper: append #t=START to a URL so the player seeks on load ──
  function addStartTime(url) {
    if (!url) return url;
    try {
      // Some players respect the #t= fragment (HTML5, JW Player, Flowplayer, etc.)
      const u = new URL(url, location.href);
      // If URL already has a hash, append; otherwise set fresh
      if (u.hash && u.hash.length > 1) {
        u.hash = u.hash + '&t=' + CLIP_START;
      } else {
        u.hash = '#t=' + CLIP_START;
      }
      return u.toString();
    } catch(e) {
      return url + '#t=' + CLIP_START;
    }
  }

  // ── Helper: take raw iframe HTML, strip fixed size attrs, force fullscreen fill ──
  function injectIframeHtml(html) {
    // Remove hardcoded width/height attributes so our CSS takes over
    const cleaned = html
      .replace(/\s+width=["']\d+["']/gi, '')
      .replace(/\s+height=["']\d+["']/gi, '')
      .replace(/\s+style=["'][^"']*["']/gi, '');
    container.innerHTML = cleaned;

    const iframe = container.querySelector('iframe');
    if (!iframe) return;

    // Clean YouTube end-screen params, then append start-time fragment
    if (iframe.src) {
      iframe.src = addStartTime(cleanEmbedUrl(iframe.src));
    }

    // Force fill + allow audio/autoplay/fullscreen
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('webkitallowfullscreen', '');
    iframe.setAttribute('mozallowfullscreen', '');
    iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope');
    iframe.removeAttribute('scrolling');

    // Scale up to clip both top ads/intros and bottom branding bar off-screen.
    // top: negative value pushes the iframe up → top ad/intro slides out of view.
    // height: oversized → bottom ad bar falls below the container's clipped edge.
    // The container itself has overflow:hidden so nothing bleeds out.
    iframe.style.cssText = [
      'position:absolute',
      'top:-12%',       // clip ~12% off the top → removes pre-roll / top ad banners
      'left:0',
      'width:100%',
      'height:130%',    // 130% tall → bottom ad bar + branding clips off-screen
      'border:none',
      'display:block',
      'pointer-events:auto',
    ].join(';');
  }

  // Priority 1: Raw embed HTML (contains <iframe ...>)
  if (v.embed && v.embed.trim().length > 0) {
    injectIframeHtml(v.embed);
    return;
  }

  // Priority 2: Plain embed URL — build our own clean iframe
  if (v.embedUrl && v.embedUrl.trim().length > 10) {
    const iframe = document.createElement('iframe');
    iframe.src = addStartTime(cleanEmbedUrl(v.embedUrl));  // clean + seek to CLIP_START on load
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('webkitallowfullscreen', '');
    iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
    iframe.style.cssText = 'position:absolute;top:-12%;left:0;width:100%;height:130%;border:none;';
    container.appendChild(iframe);
    return;
  }

  // Priority 3: Direct MP4 — native <video>, full trim control
if (v.isImage || v.mediaType === 'image') {
    container.innerHTML = `<img src="${_h(v.thumbnail)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;">`;
    return;
  }
  if (v.src && v.src.trim().length > 10) {
    const vid = document.createElement('video');
    vid.setAttribute('playsinline', '');
    vid.setAttribute('controls', '');
    vid.setAttribute('autoplay', '');
    if (v.thumbnail) vid.poster = v.thumbnail;
    vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;';
    const src = document.createElement('source');
    src.src  = v.src;
    src.type = 'video/mp4';
    vid.appendChild(src);

    // Seek to CLIP_START once metadata is loaded
    vid.addEventListener('loadedmetadata', () => {
      vid.currentTime = CLIP_START;
    });

    // Stop CLIP_END seconds before the real end, then advance to next video
    vid.addEventListener('timeupdate', () => {
      if (vid.duration && vid.duration > (CLIP_START + CLIP_END)) {
        const stopAt = vid.duration - CLIP_END;
        if (vid.currentTime >= stopAt) {
          vid.pause();
          navigateVideo('next');
        }
      }
    });

    vid.onerror = () => showNoSourceState(v);
    vid.onended = () => navigateVideo('next');
    container.appendChild(vid);
    return;
  }

  // Priority 4: Nothing — thumbnail placeholder
  showNoSourceState(v);
}

function showNoSourceState(v) {
  const container = document.getElementById('video-embed-container');
  if (!container) return;
  container.innerHTML = `
    ${v.thumbnail ? `<img src="${_h(v.thumbnail)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.3;" onerror="this.style.display='none'">` : ''}
    <div style="position:relative;text-align:center;padding:24px;">
      <div style="font-size:56px;margin-bottom:12px;">⚽</div>
      <div style="font-size:16px;font-weight:700;color:#fff;margin-bottom:6px;">${_h(v.title)}</div>
      <div style="font-size:13px;color:rgba(255,255,255,0.5);">${_h(v.competition || v.cat)}</div>
      <div style="margin-top:16px;font-size:12px;color:rgba(255,255,255,0.4);">Video unavailable</div>
    </div>`;
}

/* ── Mute / Unmute — works for both native <video> AND iframes ── */
let _isMuted = false;

// We use a single hidden <audio> context gain node to silence everything,
// AND directly mute native <video> elements. For iframes we do
// both: mute via the gain node AND inject a postMessage seek into the frame.
let _audioCtx = null;
let _gainNode  = null;

function _ensureAudioCtx() {
  if (_audioCtx) return;
  try {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    _gainNode = _audioCtx.createGain();
    _gainNode.connect(_audioCtx.destination);
  } catch(e) { /* AudioContext not supported — fallback only */ }
}

function _applyVolumeToAll(muted) {
  // Determine the active embed container (inline card slot or fallback)
  const embedId = currentVideoId != null
    ? ('vcard-embed-' + currentVideoId)
    : 'video-embed-container';
  const embedEl = document.getElementById(embedId);

  // 1. Native <video> elements — direct and reliable
  const targets = embedEl
    ? embedEl.querySelectorAll('video')
    : document.querySelectorAll('#video-embed-container video');
  targets.forEach(v => {
    v.muted  = muted;
    v.volume = muted ? 0 : 1;
  });

  // 2. Iframes — postMessage to known players (JW Player / HTML5)
  const iframes = embedEl
    ? embedEl.querySelectorAll('iframe')
    : document.querySelectorAll('#video-embed-container iframe');
  iframes.forEach(fr => {
    try {
      fr.contentWindow.postMessage(
        JSON.stringify({ method: 'setMute', value: muted }), '*'
      );
      fr.contentWindow.postMessage({ event: 'command', func: muted ? 'mute' : 'unMute', args: [] }, '*');
      fr.contentWindow.postMessage(muted ? 'mute' : 'unmute', '*');
      fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: muted ? 'mute' : 'unMute' }), '*');
    } catch(e) { /* cross-origin */ }
  });

  // 3. Web Audio gain node — intercepts ALL audio including cross-origin iframes
  _ensureAudioCtx();
  if (_gainNode) {
    _gainNode.gain.setTargetAtTime(muted ? 0 : 1, _audioCtx.currentTime, 0.05);
  }

  // 4. Also mute any audio/video inside the overlay itself
  document.querySelectorAll('#video-overlay audio, #video-overlay video').forEach(el => {
    el.muted  = muted;
    el.volume = muted ? 0 : 1;
  });
}

function toggleMute() {
  _isMuted = !_isMuted;

  const btn = document.getElementById('tt-speaker-btn');
  const on  = document.getElementById('icon-speaker-on');
  const off = document.getElementById('icon-speaker-muted');

  if (_isMuted) {
    btn.classList.add('muted');
    if (on)  on.style.display  = 'none';
    if (off) off.style.display = '';
  } else {
    btn.classList.remove('muted');
    if (on)  on.style.display  = '';
    if (off) off.style.display = 'none';
  }

  _applyVolumeToAll(_isMuted);
}

function applyMuteState() {
  _applyVolumeToAll(_isMuted);
  // Also sync button icon to current state
  const btn = document.getElementById('tt-speaker-btn');
  const on  = document.getElementById('icon-speaker-on');
  const off = document.getElementById('icon-speaker-muted');
  if (!btn) return;
  if (_isMuted) {
    btn.classList.add('muted');
    if (on)  on.style.display  = 'none';
    if (off) off.style.display = '';
  } else {
    btn.classList.remove('muted');
    if (on)  on.style.display  = '';
    if (off) off.style.display = 'none';
  }
}

/* ── Touch swipe ── */
let touchStartY = 0;
let touchStartX = 0;
let _swipeInProgress = false;

function handleTouchStart(e) {
  touchStartY = e.touches[0].clientY;
  touchStartX = e.touches[0].clientX;
}

function handleTouchEnd(e) {
  if (_swipeInProgress) return;
  const dy = touchStartY - e.changedTouches[0].clientY;
  const dx = Math.abs(touchStartX - e.changedTouches[0].clientX);
  // Only treat as vertical swipe when dy dominates
  if (Math.abs(dy) > 55 && Math.abs(dy) > dx * 1.2) {
    navigateVideo(dy > 0 ? 'next' : 'prev');
  }
}

function navigateVideo(direction) {
  if (_swipeInProgress) return;
  const idx = VIDEOS.findIndex(v => v.id === currentVideoId);
  if (idx === -1) return;

  const nextIdx = direction === 'next'
    ? (idx + 1) % VIDEOS.length
    : (idx - 1 + VIDEOS.length) % VIDEOS.length;

  const wrap = document.querySelector('.video-player-wrap');
  if (!wrap) { openVideoOverlay(VIDEOS[nextIdx].id); return; }

  _swipeInProgress = true;

  // 1. Animate current content out
  const outClass = direction === 'next' ? 'swipe-out-up' : 'swipe-out-down';
  wrap.classList.add(outClass);

  wrap.addEventListener('animationend', function onOut() {
    wrap.removeEventListener('animationend', onOut);
    wrap.classList.remove(outClass);

    // 2. Load the next video (updates embed + metadata)
    const nextV = VIDEOS[nextIdx];
    currentVideoId = nextV.id;
    window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)
    _loadVideoMeta(nextV);
    renderVideoEmbed(nextV);
    applyMuteState();

    // 3. Animate new content in
    const inClass = direction === 'next' ? 'swipe-in-up' : 'swipe-in-down';
    wrap.classList.add(inClass);
    wrap.addEventListener('animationend', function onIn() {
      wrap.removeEventListener('animationend', onIn);
      wrap.classList.remove(inClass);
      _swipeInProgress = false;
    }, { once: true });

  }, { once: true });
}

function _loadVideoMeta(v) {
  const titleEl  = document.getElementById('video-ov-info-title');
  const dateEl   = document.getElementById('video-ov-info-date');
  const handleEl = document.getElementById('tt-poster-handle');
  const likeEl   = document.getElementById('tt-like-count');
  const cmtEl    = document.getElementById('tt-comment-count');
  const saveEl   = document.getElementById('tt-save-label');
  const musicEl  = document.getElementById('tt-music-label');
  const avatarEl = document.getElementById('tt-avatar-inner');

  if (titleEl)  titleEl.textContent  = v.title;
  if (dateEl)   dateEl.textContent   = `${v.competition || v.cat} · ${v.date}`;
  if (handleEl) handleEl.textContent = v.poster || '@pitchside_official';
  if (likeEl)   likeEl.textContent   = formatCount(v.likes || 0);
  if (cmtEl)    cmtEl.textContent    = formatCount((MOCK_COMMENTS[v.id]||[]).length || v.comments || 0);
  if (saveEl)   saveEl.textContent   = savedHighlights.has(String(v.id)) ? 'Saved ✓' : 'Save';
  if (musicEl)  musicEl.textContent  = v.music ? `🎵 ${v.music}` : `🎵 ${v.competition || 'PitchSide Football'}`;
  if (avatarEl) avatarEl.src         = `https://api.dicebear.com/7.x/avataaars/svg?seed=${v.avatarSeed || v.id}`;
}

const likedVideos = new Set();

function toggleTTLike(el) {
  const btn = el.querySelector ? el.querySelector('.tt-action-btn') : el;
  const countEl = document.getElementById('tt-like-count');
  const v = VIDEOS.find(x => x.id === currentVideoId);
  if (!v) return;
  if (likedVideos.has(currentVideoId)) {
    likedVideos.delete(currentVideoId);
    v.likes = Math.max(0, (v.likes || 0) - 1);
    if (btn) btn.classList.remove('active');
  } else {
    likedVideos.add(currentVideoId);
    v.likes = (v.likes || 0) + 1;
    if (btn) btn.classList.add('active');
    showToast('Liked! ❤️');
  }
  if (countEl) countEl.textContent = formatCount(v.likes);
}

// New handler called with videoId directly
async function handleTTLike(btn, videoId) {
  try {
    const currentUser = window._psCurrentUser || window._psAuth?.currentUser;
    if (!currentUser?.uid) {
      psRequireLogin('Sign in to like videos');
      return;
    }

    const uid = currentUser.uid;
    const v = VIDEOS.find(x => String(x.id) === String(videoId));
    if (!v) return;

    // Real state comes from appState.videoMetrics (populated by
    // loadVideoMetrics' live listener), not the old likedVideos Set — that
    // Set was purely in-memory and reset on every navigation, which is why
    // likes appeared to "undo themselves" when leaving and coming back.
    const metrics = appState.videoMetrics[String(videoId)];
    const wasLiked = !!metrics?.likes?.includes(uid);

    // Optimistic instant feedback — the real, authoritative update follows
    // a moment later via the live listener (updateVideoMetricsUI), same
    // pattern already proven correct in the fan feed.
    const svg = btn.querySelector('svg');
    btn.classList.toggle('active', !wasLiked);
    if (svg) {
      svg.setAttribute('fill', !wasLiked ? '#ff3b5c' : 'none');
      svg.setAttribute('stroke', !wasLiked ? '#ff3b5c' : 'white');
    }
    if (!wasLiked) {
      btn.style.transform = 'scale(1.3)';
      setTimeout(() => btn.style.transform = 'scale(1)', 200);
    }
    showToast(!wasLiked ? 'Liked! ❤️' : 'Unliked ♡');

    // Actually performs the toggle + Firestore write (setDoc merge — safe
    // even if the videoMetrics doc doesn't exist yet) and creates the
    // owner notification on a new like.
    await likeVideo(String(videoId), uid);
  } catch (error) {
    console.error('Like error:', error);
    // Revert the optimistic red heart since the write actually failed —
    // leaving it red would show a like that was never really saved.
    if (btn) {
      const svg = btn.querySelector('svg');
      btn.classList.remove('active');
      if (svg) { svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'white'); }
    }
    const code = error?.code || 'no-code';
    const msg = error?.message || 'no message';
    const friendly = code.includes('permission-denied')
      ? '⚠️ Firebase blocked this save — check your Firestore security rules for the videoMetrics collection'
      : `⚠️ [${code}] ${msg}`.slice(0, 120);
    showToast(friendly);
  }
}

function handleTTSave(btn, videoId) {
  toggleSaveVideo(videoId);
  const svg = btn.querySelector('svg');
  const isSaved = savedVideos?.has ? savedVideos.has(String(videoId)) : false;
  if (svg) svg.setAttribute('fill', isSaved ? 'white' : 'none');
  btn.classList.toggle('active');
  btn.style.transform = 'scale(1.3)';
  setTimeout(() => btn.style.transform = 'scale(1)', 200);
}

async function repostVideo() {
  try {
    const currentUser = window._psCurrentUser || window._psAuth?.currentUser;
    if (!currentUser?.uid) {
      psRequireLogin('Sign in to repost');
      return;
    }

    if (!currentVideoId) {
      showToast('No video selected');
      return;
    }

    const v = VIDEOS.find(x => String(x.id) === String(currentVideoId));
    if (!v) {
      showToast('Video not found');
      return;
    }

    const db = window._psDb;
    const fsApi = window._psFs;

    if (!db || !fsApi) {
      showToast('Database not ready');
      return;
    }

    // Create repost in posts collection
    const postsRef = fsApi.collection(db, 'posts');
    const repostData = {
      mediaUrl: v.src || v.embedUrl || '',
      mediaType: v.mediaType || 'video',
      posterAvatar: (typeof profileData !== 'undefined' && profileData.avatarUrl) || '',
      poster: _getPosterHandle(),
      originalVideoId: String(currentVideoId),
      originalCreatorId: v.userId || v.uid,
      originalTitle: v.title,
      originalThumbnail: v.thumbnail,
      userId: currentUser.uid,
      userName: getUserDisplayName(currentUser),
      userAvatar: (typeof profileData !== 'undefined' && profileData.avatarUrl) || '',
      title: `Reposted: ${v.title}`,
      isRepost: true,
      videoId: v.videoId || v.youtubeId,
      youtubeId: v.youtubeId || v.videoId,
      embedUrl: v.embedUrl,
      embed: v.embed,
      src: v.src,
      thumbnail: v.thumbnail,
      category: v.category || v.cat || 'Football',
      userPost: true,
      playerPost: false,
      createdAt: fsApi.serverTimestamp(),
      likes: 0,
      comments: 0,
      shares: 0,
    };

    // Deterministic id => reposting the same video twice can't create duplicates.
    const _rid = 'repost_' + currentUser.uid + '_' + String(currentVideoId).replace(/[^A-Za-z0-9_-]/g, '_');
    const _existing = await fsApi.getDoc(fsApi.doc(db, 'posts', _rid)).catch(() => null);
    if (_existing && _existing.exists()) { showToast('You already reposted this'); return; }
    await fsApi.setDoc(fsApi.doc(db, 'posts', _rid), repostData);

    // Update metrics
    const metricsRef = fsApi.doc(db, 'videoMetrics', String(currentVideoId));
    await fsApi.updateDoc(metricsRef, {
      reposts: fsApi.increment(1),
      updatedAt: new Date(),
    }).catch(async (err) => {
      if (err.code === 'not-found') {
        await fsApi.setDoc(metricsRef, {
          videoId: String(currentVideoId),
          likes: [],
          likeCount: 0,
          comments: 0,
          shares: 0,
          reposts: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    });

    showToast('Reposted to your profile ✓');

    // Notify original creator
    if (v.userId || v.uid) {
      const notifRef = fsApi.collection(db, 'notifications');
      await fsApi.addDoc(notifRef, {
        type: 'repost',
        fromUserId: currentUser.uid,
        fromUserName: getUserDisplayName(currentUser),
        toUserId: v.userId || v.uid,
        videoId: String(currentVideoId),
        message: `${getUserDisplayName(currentUser)} reposted your video`,
        timestamp: new Date(),
        createdAt: fsApi.serverTimestamp(),
        read: false,
      }).catch(() => {});
    }
  } catch (error) {
    console.error('Repost error:', error);
    showToast('Failed to repost video');
  }
}

function downloadVideo() {
  const v = VIDEOS.find(x => x.id === currentVideoId);
  if (!v || !v.src) { showToast('No downloadable source for this video'); return; }
  const a = document.createElement('a');
  a.href = v.src;
  a.download = v.title.replace(/[^a-z0-9]/gi,'_').slice(0,40) + '.mp4';
  a.target = '_blank';
  a.click();
  showToast('Downloading…');
}

function toggleSaveVideoFromTT(el) {
  if (currentVideoId) toggleSaveVideo(currentVideoId);
}

// closeVideoOverlay is defined above in the inline player section

/* ═══════════════════════════════════════════
   MATCH DETAIL OVERLAY
═══════════════════════════════════════════ */
// A. postMessage listener for ScoreAxis iframe clicks
window.addEventListener('message', function(event) {
  if (event.data && event.data.type === 'match_click') {
    openMatchDetail(String(event.data.matchId), event.data.title || 'Match Details');
  }
});

// A. Transparent tap layer over the widget (for native widget link intercept)
function handleWidgetTap(e) {
  // Forward the tap through but intercept & show our overlay with a "view details" prompt
  // In production, coordinate with ScoreAxis postMessage; here we demonstrate the UX
  showToast('Tap a match in the widget ⚽');
}

/* ═══════════════════════════════════════════
   MATCH DETAIL — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// The match detail modal, NPFL/standings page, and Highlightly adapters
// used to live inline here (~38KB) — moved to match-detail.js, loaded on
// demand via dynamic import() instead of on every single app load.
//
// Every function below is a permanent, synchronous stub assigned to
// `window` right now, at initial parse time — NOT replaced once the real
// module loads. This matters for two reasons:
//   1. onclick="openMatchDetail(...)" etc. throughout the HTML need
//      `window.openMatchDetail` to exist immediately, long before anyone
//      taps a match — a stub that fetches the module on first real call
//      satisfies that without downloading match-detail.js up front.
//   2. The War Room feature (further down this file) does
//      `const _origOpenMatchDetail = window.openMatchDetail` at parse
//      time and wraps it. If these stubs were ever replaced with the
//      real functions after the module loads, that replacement would
//      silently overwrite War Room's wrapper and break the "Join War
//      Room" button on live matches. These stubs' identity never
//      changes — they just delegate to the (cached, loaded-once)
//      module every time, including calls made after it's already loaded.
let _matchDetailModulePromise = null;
function _loadMatchDetailModule() {
  if (!_matchDetailModulePromise) {
    _matchDetailModulePromise = import('./match-detail.js');
  }
  return _matchDetailModulePromise;
}

window.openMatchDetail = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.openMatchDetail(...args));
};
window.closeMatchDetail = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.closeMatchDetail(...args));
};
window.switchMatchTab = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.switchMatchTab(...args));
};
window.loadMatchOdds = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.loadMatchOdds(...args));
};
window.loadMatchH2H = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.loadMatchH2H(...args));
};
window.loadLiveTable = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.loadLiveTable(...args));
};
window.loadLeagueStandings = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.loadLeagueStandings(...args));
};
window.initNpfl = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.initNpfl(...args));
};
window.switchNpflTab = function (...args) {
  return _loadMatchDetailModule().then(mod => mod.switchNpflTab(...args));
};


/* ═══════════════════════════════════════════
   DASHBOARD ACTIONS
═══════════════════════════════════════════ */
const DASH_PANELS = ['myteam','leagues','saved','notifs'];

function dashAction(key) {
  const card = document.getElementById('dash-' + key);
  const panel = document.getElementById('panel-' + key);
  const isOpen = panel.classList.contains('open');

  // Close all panels, deactivate all cards
  DASH_PANELS.forEach(k => {
    document.getElementById('panel-' + k).classList.remove('open');
    document.getElementById('dash-' + k).classList.remove('on');
  });

  if (!isOpen) {
    panel.classList.add('open');
    card.classList.add('on');
    if (key === 'saved') renderSavedPanel();
    // Scroll into view
    setTimeout(() => panel.scrollIntoView({ behavior:'smooth', block:'nearest' }), 80);
  }
}

function toggleSel(el, name) {
  const check = el.querySelector('.sel-check');
  check.classList.toggle('checked');
  const on = check.classList.contains('checked');
  showToast(on ? `Following ${name} ✓` : `Unfollowed ${name}`);
}

function toggleNotif(el) {
  el.classList.toggle('on');
  const on = el.classList.contains('on');
  const label = el.closest('.notif-item').querySelector('.notif-label').textContent;
  showToast(on ? `${label}: On` : `${label}: Off`);
}

/* ═══════════════════════════════════════════
   PROFILE LOGIC
═══════════════════════════════════════════ */
let profileData = {
  name: '',
  email: '',
  initials: '',
  avatarUrl: null,
  handle: null,
  bio: '',
  links: [],
  pinnedPostIds: [],
};

// Your real, chosen display name (set at sign-up / edited in Profile) — never
// the raw Firebase Auth displayName, which can be empty or default to your
// email depending on how you signed in (this is why names sometimes showed
// as a Gmail address on comments/reposts/notifications). Use this everywhere
// a user-facing name is written, instead of currentUser.displayName directly.
// Emoji-safe initials (splits by code point, not UTF-16 half).
function _psInitials(name) {
  return String(name || '').trim().split(/\s+/).filter(Boolean)
    .map(w => Array.from(w)[0]).join('').slice(0, 2).toUpperCase() || 'F';
}
// Only ever allow http(s) links (blocks javascript: URLs in profile links).
function _safeUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; }
  catch (e) { return ''; }
}
let _psMyPostCount = null;
async function _psRefreshMyVideoCount() {
  const uid = window._psCurrentUser && window._psCurrentUser.uid;
  const { db, collection, query, where, getCountFromServer } = window._psFs || {};
  if (!uid || !db || !getCountFromServer) return;
  try {
    const s = await getCountFromServer(query(collection(db, 'posts'), where('userId', '==', uid)));
    _psMyPostCount = s.data().count;
    const el = document.getElementById('stat-videos');
    if (el) el.textContent = _psMyPostCount;
  } catch (e) { console.warn('[Profile] video count failed:', e); }
}

function getUserDisplayName(currentUser) {
  if (profileData && profileData.name) return profileData.name;
  if (currentUser && currentUser.displayName && !currentUser.displayName.includes('@')) return currentUser.displayName;
  return 'Fan';
}

function triggerAvatarUpload() {
  document.getElementById('avatar-file-input').click();
}

// Prefer the user's actual reserved @handle; fall back to deriving one from
// their display name for anyone who hasn't set a handle yet (legacy posts,
// or a user who hasn't opened the edit-profile form since this was added).
function _getPosterHandle() {
  if (profileData && profileData.handle) return '@' + profileData.handle;
  return '@' + ((profileData && profileData.name) || 'pitchside').replace(/\s+/g,'').toLowerCase();
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const img = document.getElementById('profile-avatar-img');
  const initials = document.getElementById('profile-initials');

  // Show it immediately from the local file so it feels instant — swapped
  // for the real hosted URL once the upload actually finishes.
  const localPreviewUrl = URL.createObjectURL(file);
  img.src = localPreviewUrl;
  img.style.display = 'block';
  initials.style.display = 'none';

  const _cu = window._psCurrentUser;
  if (!_cu) {
    psRequireLogin('Sign in to save your profile photo');
    return;
  }

  try {
    showToast('Uploading photo…');
    if (file.size > 5 * 1024 * 1024) throw new Error('Photo is too large (max 5 MB)');
    const presignRes = await fetch('/api/r2-upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await window._psAuthHeaders()) },
      body: JSON.stringify({ fileName: 'avatar.jpg', fileType: file.type, fileSize: file.size }),
    });
    const presignData = await presignRes.json();
    if (!presignRes.ok || !presignData.uploadUrl) {
      throw new Error(presignData.error || 'Could not get upload URL');
    }

    const putRes = await fetch(presignData.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!putRes.ok) throw new Error('Upload to storage failed');

    const hostedUrl = presignData.publicUrl;
    profileData.avatarUrl = hostedUrl;
    img.src = hostedUrl; // swap from local blob to the real, permanent URL
    URL.revokeObjectURL(localPreviewUrl);

    // Persist to Firestore so it's still there next time they open the app,
    // and so other people viewing this profile see it too.
    const { doc, setDoc, db } = window._psFs || {};
    if (doc && db) {
      await setDoc(doc(db, 'users', _cu.uid), { avatarUrl: hostedUrl }, { merge: true });
      try { profileData.avatarUrl = hostedUrl; psRefreshMyIdentity(); } catch (e) {}
    }

    showToast('Profile photo updated ✓');
  } catch (err) {
    console.warn('[Avatar] upload failed:', err);
    showToast('⚠️ Could not save photo — check your connection and try again');
    URL.revokeObjectURL(localPreviewUrl);
    // Revert to whatever was showing before the failed attempt
    if (profileData.avatarUrl) {
      img.src = profileData.avatarUrl;
    } else {
      img.style.display = 'none';
      initials.style.display = 'flex';
    }
  }
}

function updateProfileStats() {
  const currentUid = window._psAuth?.currentUser?.uid || '';

  // Was previously two different rules for "how many videos do I have":
  // this required a `userPost` flag AND merged in a separate per-device
  // localStorage cache, while the swipe-in profile overlay just counted
  // every video matching your uid — no flag requirement, no local cache.
  // Same account, two different numbers (9 vs 18 is exactly this kind of
  // mismatch). VIDEOS is already the live, authoritative list — including
  // your own just-posted content via the optimistic local entry added at
  // post time — so there's no need for a second, separately-drifting
  // local cache on top of it. Now matches the overlay's count exactly.
  const merged = VIDEOS.filter(function(v) {
    return v.userId === currentUid || v.uid === currentUid;
  });

  var videoCount = merged.length;

  // Store in global cache for My Videos modal
  window._userVideosCache = merged;

  // Update the stats display in the profile
  var teamsCount = selectedTeams.size;
  var leaguesCount = selectedLeagues.size;

  var statV = document.getElementById('stat-videos');
  var statT = document.getElementById('stat-teams');
  var statL = document.getElementById('stat-leagues');

  if (statV) statV.textContent = (_psMyPostCount !== null ? _psMyPostCount : videoCount);
  if (statT) statT.textContent = teamsCount;
  if (statL) statL.textContent = leaguesCount;
}

function openEditProfile() {
  document.getElementById('edit-username').value = profileData.handle || '';
  document.getElementById('edit-name').value  = profileData.name;
  document.getElementById('edit-email').value = profileData.email;
  const bioEl = document.getElementById('edit-bio');
  if (bioEl) bioEl.value = profileData.bio || '';
  const links = profileData.links || [];
  const l1 = document.getElementById('edit-link1');
  const l2 = document.getElementById('edit-link2');
  if (l1) l1.value = (links[0] && links[0].url) || '';
  if (l2) l2.value = (links[1] && links[1].url) || '';
  document.getElementById('edit-profile-form').classList.add('open');
  document.getElementById('profile-stats').style.display       = 'none';
  document.getElementById('profile-menu-items').style.display  = 'none';
}

function closeEditProfile() {
  document.getElementById('edit-profile-form').classList.remove('open');
  document.getElementById('profile-stats').style.display      = '';
  document.getElementById('profile-menu-items').style.display = '';
}

async function saveProfile() {
  let prevHandle = profileData.handle || '';
  // If the handle is missing from memory, look at what's really stored before
  // saving — otherwise an empty value could overwrite your real username.
  if (!prevHandle && window._psCurrentUser && window._psFs && window._psFs.db) {
    try {
      const sd = await window._psFs.getDoc(window._psFs.doc(window._psFs.db, 'users', window._psCurrentUser.uid));
      if (sd.exists() && sd.data().handle) { prevHandle = sd.data().handle; profileData.handle = prevHandle; }
    } catch (e) {}
  }
  const usernameRaw = document.getElementById('edit-username').value.trim();
  const name  = document.getElementById('edit-name').value.trim()  || profileData.name;
  const email = profileData.email; // sign-in email is read-only here
  const bioEl = document.getElementById('edit-bio');
  const bio   = bioEl ? bioEl.value.trim().slice(0, 150) : (profileData.bio || '');
  const l1El  = document.getElementById('edit-link1');
  const l2El  = document.getElementById('edit-link2');
  const links = [l1El && l1El.value.trim(), l2El && l2El.value.trim()]
    .filter(Boolean)
    .map(u => _safeUrl(u)).filter(Boolean)
    .map(url => ({ url, label: _deriveLinkLabel(url) }));

  const _cu = window._psCurrentUser;
  const { doc, getDoc, setDoc, db, authUpdateProfile } = window._psFs || {};

  // ── Validate + reserve the username, if it was changed ──
  let handle = profileData.handle || '';
  if (usernameRaw) {
    const normalized = usernameRaw.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (normalized.length < 3 || normalized.length > 20) {
      showToast('⚠️ Username must be 3–20 characters (letters, numbers, underscore only)');
      return;
    }
    if (normalized !== handle) {
      if (doc && getDoc && db) {
        try {
          const takenSnap = await getDoc(doc(db, 'handles', normalized));
          if (takenSnap.exists() && takenSnap.data().uid !== (_cu && _cu.uid)) {
            showToast('⚠️ @' + normalized + ' is already taken — try another');
            return;
          }
        } catch (e) {
          // If we can't verify uniqueness (offline, etc.), don't silently
          // let a possible collision through — block and ask them to retry.
          console.warn('[Profile] username check failed:', e);
          showToast('⚠️ Could not verify that username — check your connection and try again');
          return;
        }
      }
      handle = normalized;
    }
  }

  profileData = { ...profileData, name, email, handle, bio, links,
    initials: _psInitials(name) };

  document.getElementById('profile-name').textContent  = name;
  document.getElementById('profile-email').textContent = email;
  const usernameEl = document.getElementById('profile-username');
  if (usernameEl) usernameEl.textContent = handle ? '@' + handle : '';
  if (!profileData.avatarUrl) {
    document.getElementById('profile-initials').textContent = profileData.initials;
  }
  closeEditProfile();

  // ── Persist to Firestore so it survives a refresh and other people see it ──
  if (_cu && doc && setDoc && db) {
    try {
      // One atomic batch: claim the new handle, release the old one, save the
      // profile. If the handle was taken meanwhile, nothing is written at all.
      const { writeBatch, getDoc: _gd } = window._psFs;
      const batch = writeBatch(db);
      if (handle && handle !== prevHandle) {
        // A name that is already reserved FOR YOU can't be re-created (rules forbid
        // updates), so only claim it if it doesn't exist yet.
        let mine = false;
        try { const hs = await _gd(doc(db, 'handles', handle)); mine = hs.exists() && hs.data().uid === _cu.uid; } catch (e) {}
        if (!mine) batch.set(doc(db, 'handles', handle), { uid: _cu.uid });
        if (prevHandle) {
          try {
            const old = await _gd(doc(db, 'handles', prevHandle));
            if (old.exists() && old.data().uid === _cu.uid) batch.delete(doc(db, 'handles', prevHandle));
          } catch (e) {}
        }
      }
      if (handle) {
        try {
          const { collection: _col, query: _qry, where: _whr, getDocs: _gds } = window._psFs;
          const owned = await _gds(_qry(_col(db, 'handles'), _whr('uid', '==', _cu.uid)));
          owned.docs.forEach(d => { if (d.id !== handle) batch.delete(d.ref); });   // old names get freed
        } catch (e) {}
      }
      const _payload = { name, bio, links };
      if (handle) _payload.handle = handle;   // never write an empty username over a real one
      batch.set(doc(db, 'users', _cu.uid), _payload, { merge: true });
      await batch.commit();
      // Keep Firebase Auth's own displayName in sync too — several places
      // (including the initial post-login flash before Firestore data
      // loads) read user.displayName directly, and it never updates on
      // its own after signup.
      if (authUpdateProfile) {
        try { await authUpdateProfile(_cu, { displayName: name }); }
        catch (e) { console.warn('[Profile] Auth displayName sync failed:', e); }
      }
      showToast('Profile updated ✓');
      psRefreshMyIdentity();
    } catch (e) {
      console.warn('[Profile] Firestore save failed:', e);
      if (e && e.code === 'permission-denied' && handle !== prevHandle) {
        profileData.handle = prevHandle || null;
        const u2 = document.getElementById('profile-username');
        if (u2) u2.textContent = prevHandle ? '@' + prevHandle : '';
        showToast('⚠️ @' + handle + ' is already taken — try another');
      } else {
        showToast('⚠️ Shown here, but saving to your account failed — check your connection and try again');
      }
    }
  } else {
    showToast('Profile updated ✓');
  }
}

// Turns a pasted URL into a short label for display, e.g.
// "https://instagram.com/mayowa" -> "instagram.com"
function _deriveLinkLabel(url) {
  try {
    const withScheme = /^https?:\/\//i.test(url) ? url : 'https://' + url;
    return new URL(withScheme).hostname.replace(/^www\./, '');
  } catch (e) {
    return url;
  }
}

function confirmSignOut() {
  if (confirm('Sign out of PitchSide?')) {
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js').then(({ getAuth, signOut }) => {
      signOut(getAuth()).then(() => {
        showToast('Signed out. See you next match! 👋');
        // Full reload = guaranteed clean slate (no previous-account data in memory).
        setTimeout(() => { location.reload(); }, 500);
      });
    });
  }
}

/* ═══════════════════════════════════════════
   EXPLORE FILTER — Unified mixed-feed renderer
═══════════════════════════════════════════ */

/* ── Helper: render a news card inside the explore grid ── */
function _exploreNewsCard(n) {
  const catColor = (function(cat) {
    const map = {
      'transfer':'#f59e0b','transfers':'#f59e0b',
      'premier league':'#6366f1','pl':'#6366f1',
      'champions league':'#3b82f6','ucl':'#3b82f6',
      'nigeria football':'#16a34a','nigeria':'#16a34a','npfl':'#16a34a',
      'la liga':'#ef4444','bundesliga':'#eab308',
    };
    return map[(cat||'').toLowerCase()] || '#10b981';
  })(n.category);
  const hasImg = n.imageUrl && n.imageUrl.length > 10;
  window._newsLookup = window._newsLookup || {}; window._newsLookup[n.id] = n;
  return `
    <div class="vcard" style="cursor:pointer;" data-newsid="${_h(String(n.id))}" onclick="_openNewsById(this.dataset.newsid)">
      <div class="vthumb" style="position:relative;background:linear-gradient(135deg,#0f172a,#1e293b);">
        ${hasImg
          ? `<img src="${_h(n.imageUrl)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none'">`
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:48px;">${n.emoji||'⚽'}</div>`}
        <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);border-radius:8px;padding:3px 8px;font-size:9px;font-weight:700;color:#fff;letter-spacing:.04em;">📰 NEWS</div>
        <div style="position:absolute;top:8px;right:8px;background:${catColor}22;border:1px solid ${catColor}55;border-radius:8px;padding:2px 8px;font-size:9px;font-weight:700;color:${catColor};text-transform:uppercase;">${n.category!=='general'?n.category:''}</div>
      </div>
      <div class="vinfo" style="padding:10px 12px 12px;">
        <div style="font-weight:700;font-size:13px;color:var(--text);line-height:1.35;margin-bottom:5px;">${_h(n.title)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:11px;color:var(--text3);">📰 ${n.source} · ${n.timeAgo}</span>
          <span style="margin-left:auto;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:${catColor}15;color:${catColor};">READ</span>
        </div>
      </div>
    </div>`;
}

/* ── Render ALL explore: videos + news mixed ── */
function _renderExploreAll() {
  const container = document.getElementById('explore-grid');
  if (!container) return;

  let html = '';
  const newsLookup = {};
  (_newsAllDocs||[]).forEach(n => { newsLookup[n.id] = n; });
  window._newsLookup = { ...window._newsLookup, ...newsLookup };

  // Filter out demo/fake videos — only show real ones from Firebase or Scorebat
  const realVideos = VIDEOS.filter(v => {
    const id = String(v.id || '');
    return !id.startsWith('demo') && (v.embedUrl || v.videoUrl || v.embed);
  });

  // Add Scorebat videos to explore
  const sbVideos = (_sbAllVideos || []).slice(0, 20).map((v, i) => ({
    id: 'sb_' + i,
    title: v.title || 'Highlight',
    thumbnail: v.thumbnail || '',
    competition: v.competition || 'Football',
    cat: v.competition || 'Football',
    embedUrl: v.videos?.[0]?.embed || v.embed || '',
    fromAPI: true,
    isOfficial: true,
    userPost: false,
    isScorebat: true,
    sbEmbed: v.videos?.[0]?.embed || v.embed || '',
    sbTitle: v.title || 'Highlight',
  }));

  const allVideos = [...sbVideos, ...realVideos];

  // Build fully mixed/shuffled feed of all content types
  const news = [...(_newsAllDocs||[])];

  const sbItems = allVideos.filter(v => v.isScorebat).map(v => {
    const thumb = v.thumbnail || 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E';
    const title = (v.sbTitle || '').replace(/'/g, "\\'");
    const embed = (v.sbEmbed || '').replace(/'/g, "\\'");
    return `
      <div class="vcard" onclick="openSBPlayer('${title}','${embed}')" style="cursor:pointer;">
        <div class="vthumb" style="position:relative;">
          <img src="${thumb}" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.src='data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E'">
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
            <div style="background:rgba(16,185,129,0.9);border-radius:50%;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
              <svg width="18" height="18" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
          <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.65);border-radius:8px;padding:3px 8px;font-size:9px;font-weight:700;color:#fff;">${v.competition}</div>
          <div style="position:absolute;top:8px;right:8px;"><span class="verified-badge"><svg width="9" height="9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg> OFFICIAL</span></div>
        </div>
        <div class="vmeta">
          <div class="vinfo">
            <div class="vuser"><span class="vhandle">@pitchside_official</span></div>
            <div class="vtitle">${_h(v.title)}</div>
          </div>
        </div>
      </div>`;
  });

  const firebaseItems = allVideos.filter(v => !v.isScorebat && !v.userPost && !v.playerPost).map(v => _videoToExploreCard(v));
  const newsItems = news.map(n => _exploreNewsCard(n));

  // Official cards + news, shuffled
  const allItems = [...sbItems, ...firebaseItems, ...newsItems];
  for (let i = allItems.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allItems[i], allItems[j]] = [allItems[j], allItems[i]];
  }
  // Fan + player posts become tall "shorts": one swipeable rail after every 7 official cards
  const fanPool = allVideos.filter(v => v.userPost || v.playerPost)
    .sort((a, b) => ((b.likes || 0) * 3 + (b.comments || 0) * 4) - ((a.likes || 0) * 3 + (a.comments || 0) * 4) || (b._ts || 0) - (a._ts || 0));
  html = _exBuildPage(allItems, fanPool);

  if (!html) { showFirebaseFetchingState(); return; }
  container.innerHTML = html;
  requestAnimationFrame(() => _startScrollObserver());
}

/* ── Convert a video object to an explore card HTML string ── */
function _videoToExploreCard(v) {
  const isSaved = savedHighlights.has(String(v.id));
  const hasThumbnail = v.thumbnail && v.thumbnail.length > 10;
  const thumbUrl = applyCloudinaryQuality(v.thumbnail || '');
  const catColors = {
    'UCL':'#3b82f6','PL':'#6366f1','NPFL':'#16a34a','Trending':'#f43f5e',
    'Nigeria':'#16a34a','Africa':'#f59e0b','La Liga':'#ef4444','Bundesliga':'#eab308',
  };
  const catColor = catColors[v.cat] || '#10b981';
  const sourceBadge = _sourceBadge(v);
  const aiDescription = v.description || v.title || '';
  const gradA = v.gradientA || '#0f172a';
  const gradB = v.gradientB || '#1e293b';
  const isDemoCard = v.id && String(v.id).startsWith('demo');

  return `
    <div class="vcard" id="vcard-${v.id}" data-videoid="${v.id}" style="position:relative;cursor:pointer;" onclick="openHlPlayerById(String(this.dataset.videoid))">
      <div class="vthumb" style="position:relative;" id="vcard-thumb-${v.id}">
${isDemoCard
          ? `<div style="width:100%;height:100%;background:linear-gradient(135deg,${gradA},${gradB});display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
               <div style="font-size:52px;filter:drop-shadow(0 2px 8px rgba(0,0,0,0.5));">${v.emoji||getCatEmoji(v.cat)}</div>
               <div style="background:rgba(16,185,129,0.9);border-radius:50%;width:52px;height:52px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(16,185,129,0.5);">
                 <svg width="22" height="22" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
               </div>
             </div>`
          : hasThumbnail ? `<img src="${_h(thumbUrl)}" alt="${_h(v.title)}" loading="lazy"
               style="width:100%;height:100%;object-fit:cover;display:block;"
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">`
            : `<div class="vthumb-ph" style="background:linear-gradient(135deg,#0f172a,#1e293b);">`
        }
        ${!isDemoCard ? `
          <div style="font-size:32px;margin-bottom:6px;">${v.emoji||getCatEmoji(v.cat)}</div>
          <div class="play-btn">
            <svg width="22" height="22" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>` : ''}
        <div id="vcard-embed-${v.id}" style="display:none;position:absolute;inset:0;width:100%;height:100%;background:#000;overflow:hidden;"></div>
        <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);border-radius:8px;padding:3px 8px;font-size:9px;font-weight:700;color:#fff;letter-spacing:.04em;z-index:5;">${v.competition||v.cat}</div>
        ${(v.fromAPI||(v.competition&&!v.userPost))?`<div style="position:absolute;top:8px;right:8px;z-index:6;"><span class="verified-badge"><svg width="9" height="9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg> OFFICIAL</span></div>`:''}
        <div style="position:absolute;bottom:0;left:0;right:0;height:28%;z-index:10;pointer-events:auto;background:transparent;" id="vcard-blocker-${v.id}"></div>
        <div class="ai-insight-overlay" id="ai-overlay-${v.id}">
          <div class="ai-insight-header">
            <div class="ai-insight-title">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 5v6m0 2v2"/></svg>
              AI ANALYSIS
            </div>
            <button class="ai-insight-close" onclick="event.stopPropagation();closeAiInsight('${v.id}')">✕</button>
          </div>
          <div class="ai-insight-text" id="ai-insight-text-${v.id}">
            <div class="ai-insight-loader" id="ai-insight-loader-${v.id}">
              <div class="ai-insight-dots"><span></span><span></span><span></span></div>
              <span>Analysing highlight…</span>
            </div>
          </div>
        </div>
      </div>
      <div class="vinfo" style="padding:10px 12px 12px;">
        <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;">
          <div ${(v.userPost && v.userId) ? `data-av-uid="${_h(v.userId)}"` : ''} style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,${catColor},${catColor}99);display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;overflow:hidden;">${(v.userPost && v.userId) ? _h(_ffAvatarInitial(v.userName || v.poster)) : getCatEmoji(v.cat)}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;margin-bottom:2px;flex-wrap:wrap;">
              <div class="vtitle" style="font-size:13px;line-height:1.35;margin-bottom:0;">${_h(v.title)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="font-size:11px;color:var(--text3);"><span ${(v.userPost && v.userId) ? `data-hdl-uid="${_h(v.userId)}"` : ''}>${(v.userPost && v.userId) ? '@fan' : (v.poster||'@pitchside')}</span> · ${v.date}</span>
              ${sourceBadge}
            </div>
          </div>
          <div data-vid="${_h(String(v.id))}" onclick="event.stopPropagation();toggleSaveVideo(this.dataset.vid,this)"
               style="font-size:16px;cursor:pointer;flex-shrink:0;padding:2px;color:${isSaved?'#10b981':'var(--text3)'};"
               title="${isSaved?'Saved':'Save'}">🔖</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${v.competition?`<span style="background:rgba(16,185,129,0.15);color:#10b981;border-radius:10px;padding:2px 7px;font-size:9px;font-weight:700;letter-spacing:.04em;">${v.competition.toUpperCase().slice(0,18)}</span>`:''}
          <button class="ai-analysis-btn" onclick="event.stopPropagation();openAiInsight('${v.id}','${escapeAttr(aiDescription)}')">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 5v6m0 2v2"/></svg>
            AI Analysis
          </button>
          <span style="font-size:11px;color:var(--text3);margin-left:auto;">❤️ <span data-likes-for="${_h(String(v.id))}">${formatCount(psLikeCount(v))}</span></span>
          <span style="font-size:11px;color:var(--text3);">💬 ${formatCount(v.comments||0)}</span>
        </div>
      </div>
    </div>`;
}

function filterExplore(val) {
  const q = val.toLowerCase();
  if (!q) { _renderExploreAll(); return; }
  const filteredVids = VIDEOS.filter(v =>
    v.title.toLowerCase().includes(q) ||
    (v.competition || '').toLowerCase().includes(q) ||
    (v.cat || '').toLowerCase().includes(q) ||
    (v.poster || '').toLowerCase().includes(q)
  );
  const filteredNews = (_newsAllDocs||[]).filter(n =>
    (n.title||'').toLowerCase().includes(q) ||
    (n.category||'').toLowerCase().includes(q) ||
    (n.source||'').toLowerCase().includes(q)
  );
  const container = document.getElementById('explore-grid');
  if (!container) return;
  let html = filteredVids.map(_videoToExploreCard).join('') + filteredNews.map(_exploreNewsCard).join('');
  container.innerHTML = html || '<div style="text-align:center;padding:40px;color:var(--text3);">No results found</div>';
  requestAnimationFrame(() => _startScrollObserver());
}

function selExpCat(el, cat) {
  window._activeExploreSource = 'category';
  document.getElementById('explore-grid')?.classList.remove('fan-short-grid');
  document.querySelectorAll('#page-explore .pill').forEach(p => p.classList.remove('on'));
  el.classList.add('on');
  // Category pills filter videos only (official + fan + player) by competition
  let filtered;
  if (cat === 'UCL') {
    filtered = VIDEOS.filter(v =>
      (v.cat||'').toUpperCase() === 'UCL' ||
      (v.competition||'').toLowerCase().includes('champions')
    );
  } else if (cat === 'PL') {
    filtered = VIDEOS.filter(v =>
      (v.cat||'').toUpperCase() === 'PL' ||
      (v.competition||'').toLowerCase().includes('premier')
    );
  } else if (cat === 'NPFL' || cat === 'Nigeria') {
    filtered = VIDEOS.filter(v =>
      (v.cat||'').toLowerCase().includes('npfl') ||
      (v.cat||'').toLowerCase().includes('nigeria') ||
      (v.competition||'').toLowerCase().includes('nigeria') ||
      (v.title||'').toLowerCase().includes('npfl') ||
      (v.title||'').toLowerCase().includes('nigeria')
    );
  } else if (cat === 'La Liga') {
    filtered = VIDEOS.filter(v =>
      (v.cat||'').toLowerCase().includes('la liga') ||
      (v.competition||'').toLowerCase().includes('la liga')
    );
  } else {
    filtered = VIDEOS.filter(v =>
      v.cat === cat ||
      (v.competition||'').toLowerCase().includes(cat.toLowerCase())
    );
  }
  const container = document.getElementById('explore-grid');
  if (!container) return;
  container.innerHTML = filtered.length
    ? filtered.map(_videoToExploreCard).join('')
    : '<div style="text-align:center;padding:40px;color:var(--text3);">No posts in this category yet</div>';
  requestAnimationFrame(() => _startScrollObserver());
}

/* ── Filter explore by source type: all / official / fan / player ── */
function selExpType(btn, type) {
  window._exPage = 1;
  window._activeExploreSource = type;
  document.querySelectorAll('#page-explore .pill').forEach(p => p.classList.remove('on'));
  btn.classList.add('on');
  const container = document.getElementById('explore-grid');
  if (!container) return;
  container.classList.remove('fan-short-grid');

  if (type === 'all') {
    // ALL = videos (all types) + news articles interleaved
    _renderExploreAll();
    return;
  }

  if (type === 'official') {
    // Official = bot/API highlights + news only (no user or player posts)
    const officialVids = VIDEOS.filter(v => !v.userPost && !v.playerPost);
    const newsLookup = {};
    (_newsAllDocs||[]).forEach(n => { newsLookup[n.id] = n; });
    window._newsLookup = { ...window._newsLookup, ...newsLookup };
    const _offItems = [...officialVids.map(_videoToExploreCard), ...(_newsAllDocs||[]).map(_exploreNewsCard)];
    container.innerHTML = _offItems.length ? _exBuildPage(_offItems, []) : '<div style="text-align:center;padding:40px;color:var(--text3);">No official content yet</div>';
    requestAnimationFrame(() => _startScrollObserver());
    return;
  }

  if (type === 'following' || type === 'friends') { _renderRelationshipFeed(type); return; }
  if (type === 'fan') { _renderShortsTab('fan'); return; }
  if (type === 'player') { _renderShortsTab(type); return; }
  container.innerHTML = VIDEOS.map(_videoToExploreCard).join('');
  requestAnimationFrame(() => _startScrollObserver());
}



/* ═══════════════════════════════════════════
   TOAST
═══════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
/* ═══════════════════════════════════════════
   MASTER INIT — single DOMContentLoaded
═══════════════════════════════════════════ */
// Honest network-status banner — matches WhatsApp/Facebook's approach of
// telling you when you're offline instead of leaving features to silently
// hang with no explanation of why nothing is working.
function initConnectivityBanner() {
  const banner = document.getElementById('net-banner');
  const text = document.getElementById('net-banner-text');
  if (!banner || !text) return;

  function show(msg, color) {
    text.textContent = msg;
    banner.style.background = color;
    banner.style.transform = 'translateY(0)';
  }
  function hide() {
    banner.style.transform = 'translateY(-100%)';
  }

  window.addEventListener('offline', () => show("You're offline — some things won't work until you're back", '#ef4444'));
  window.addEventListener('online', () => {
    show('Back online ✓', '#10b981');
    setTimeout(hide, 2000);
  });

  if (!navigator.onLine) show("You're offline — some things won't work until you're back", '#ef4444');
}

document.addEventListener('DOMContentLoaded', function () {

  // ── Connectivity banner ──
  try { initConnectivityBanner(); } catch(e){}

  // ── Dashboard lists ──
  try { renderSelectionList('team-list',   ALL_TEAMS,   selectedTeams); } catch(e){}
  try { renderSelectionList('league-list', ALL_LEAGUES, selectedLeagues); } catch(e){}

  // ── Ticker ──
  try { initTicker(); } catch(e){}

  // ── Profile stats ──
  try { updateProfileStats(); } catch(e){}

  // ── Nav active state ──
  // Explore is the first nav item and is already marked active in HTML

  // ── Comment enter key ──
  const ci = document.getElementById('comment-input');
  if (ci) ci.addEventListener('keydown', e => { if(e.key==='Enter') submitComment(); });

  // ── Editor canvas click ──
  const canvas = document.getElementById('editor-canvas');
  if (canvas) canvas.addEventListener('click', () => {
    document.querySelectorAll('.text-overlay-item,.sticker-overlay-item')
      .forEach(e => e.classList.remove('selected'));
    selectedTextEl = null;
  });

  // ── Speaker: always start unmuted (ON) ──
  _isMuted = false;
  try { applyMuteState(); } catch(e){}

  // ── AI chips: now rendered lazily when the AI tab is opened (see
  // switchPage's 'ai' branch) instead of eagerly here at startup.

  // ── Fan streak check ──
  try { checkFanStreak(); } catch(e){}

  // ── CHANGE 2: Start Firebase real-time feed listener ──
  // activateFirebaseListener() is also called from onAuthStateChanged above,
  // but calling it here ensures the fetching state shows immediately on load.
  try {
    showFirebaseFetchingState();
    // Attempt Firebase connection
    const _waitForFs = setInterval(() => {
      if (window._psFs && window._psFs.onSnapshot) {
        clearInterval(_waitForFs);
        activateFirebaseListener();
      }
    }, 150);
    // Hard timeout: if Firestore SDK never loads in 5s, load fallback content
    setTimeout(() => { clearInterval(_waitForFs); if (VIDEOS.length === 0) loadFallbackVideos(); }, 5000);
  } catch(e) { console.warn('[PitchSide] Feed init error:', e); }
});

/* ═══════════════════════════════════════════
   COMMENTS
═══════════════════════════════════════════ */
const MOCK_COMMENTS = {
  1: [
    { user: 'FootballFan92', initials: 'FF', text: 'What a game! Real Madrid were absolutely electric in the second half.', time: '2h ago' },
    { user: 'UCLWatcher', initials: 'UW', text: "Bellingham's movement was insane. Man City couldn't handle him at all.", time: '1h ago' },
    { user: 'TacticsGuru', initials: 'TG', text: "Pep's high press completely backfired here. Madrid exploited it perfectly on the counter.", time: '45m ago' },
    { user: 'GoalMachine', initials: 'GM', text: 'CHAMPIONS LEAGUE NIGHTS 🔥🔥🔥', time: '30m ago' },
  ],
  2: [
    { user: 'GoalOfTheWeek', initials: 'GW', text: "That bicycle kick at 3:42 is genuinely one of the best goals I've ever seen.", time: '3h ago' },
    { user: 'Striker99', initials: 'S9', text: "Mbappe's free kick should've been in here too honestly", time: '2h ago' },
    { user: 'PitchsidePro', initials: 'PP', text: "Top 10 every week never disappoints. Keep them coming!", time: '1h ago' },
  ],
  3: [
    { user: 'TacticsBoard', initials: 'TB', text: "Arteta's 4-3-3 pressing shape was textbook here. Brilliant analysis.", time: '5h ago' },
    { user: 'FootballIQ', initials: 'FI', text: "The way Arsenal shut down Liverpool's buildup from the back was phenomenal.", time: '4h ago' },
  ],
  4: [
    { user: 'MbappeFan', initials: 'MF', text: "He's on another level right now. Absolute monster season 🐐", time: '6h ago' },
    { user: 'LaLigaLover', initials: 'LL', text: 'His Spanish has improved so much too haha, great interview!', time: '5h ago' },
    { user: 'GoalMachine', initials: 'GM', text: 'Hat trick AND this interview?? What a day for him', time: '3h ago' },
  ],
  5: [
    { user: 'EvertonTil', initials: 'ET', text: "Finally! Can't wait to see us in the new ground. This has been years in the making.", time: '1d ago' },
    { user: 'ArchitectFan', initials: 'AF', text: 'The design looks incredible. Best new stadium in the PL for sure.', time: '20h ago' },
  ],
  6: [
    { user: 'SkillsKing', initials: 'SK', text: "Practiced the elastico for months and still can't do it 😭", time: '8h ago' },
    { user: 'FutsalPro', initials: 'FP', text: "The slow-mo breakdown is so helpful. Best tutorial I've seen on this.", time: '6h ago' },
    { user: 'StreetBaller', initials: 'SB', text: 'The key is in the ankle snap. Once you get that it clicks instantly.', time: '4h ago' },
  ],
};

function openComments() {
  if (!currentVideoId) return;
  const panel = document.getElementById('comment-panel');
  panel.classList.add('active');
  renderComments(currentVideoId);
  if (window._psCurrentUser && window._psCurrentUser.uid) setTimeout(() => document.getElementById('comment-input').focus(), 300);
}

function closeComments() {
  document.getElementById('comment-panel').classList.remove('active');
  document.getElementById('comment-input').value = '';
}



// comment enter key handled in master init above

/* ═══════════════════════════════════════════
   SHARE
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   POST STUDIO
═══════════════════════════════════════════ */

/* ── Data ── */
const FILTERS = [
  {id:'normal',  label:'Normal',  emoji:'🖼️'},
  {id:'vivid',   label:'Vivid',   emoji:'🌈'},
  {id:'cool',    label:'Cool',    emoji:'❄️'},
  {id:'warm',    label:'Warm',    emoji:'🌅'},
  {id:'mono',    label:'Mono',    emoji:'⬛'},
  {id:'fade',    label:'Fade',    emoji:'☁️'},
  {id:'drama',   label:'Drama',   emoji:'🎭'},
  {id:'golden',  label:'Golden',  emoji:'🌟'},
  {id:'neon',    label:'Neon',    emoji:'💜'},
  {id:'vintage', label:'Vintage', emoji:'📷'},
];

const STICKERS_FOOTBALL    = ['⚽','🥅','🏟️','🥇','🏆','🎽','👟','🤾','🧤','🪃','🎯','⚡'];
const STICKERS_REACTIONS   = ['🔥','❤️','😍','😭','🤯','👏','💯','🫡','😤','🥹','👀','🫶'];
const STICKERS_CELEBRATIONS= ['🎉','🎊','🙌','🥳','💃','🕺','🎆','✨','🏅','🥂','🎤','🎸'];
// Mirrored onto window: these are const (never reassigned, so a one-time
// mirror is enough, unlike lsData below which needs re-mirroring on every
// reassignment) but top-level const in a classic script still doesn't
// attach to window — war-room.js (a real ES module, loaded via dynamic
// import) can't see them otherwise. See match-detail.js's header comment
// for the fuller explanation of why this class of bug exists at all.
window.STICKERS_FOOTBALL = STICKERS_FOOTBALL;
window.STICKERS_REACTIONS = STICKERS_REACTIONS;
window.STICKERS_CELEBRATIONS = STICKERS_CELEBRATIONS;

// Shared by both the Find Friends feature (below) and war-room.js's
// message-avatar rendering — a plain function declaration, so it's
// safely visible to war-room.js as a bare identifier once loaded (same
// safety class as _esc/showToast/normalizeLiveScoreStatus).
function _wrInitials(name) {
  if (!name) return 'F';
  return name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

const MUSIC_TRACKS = [
  {name:'Crowd Roar Anthem',    artist:'PitchSide Sounds', emoji:'🏟️'},
  {name:'Victory March',        artist:'Stadium Classics',  emoji:'🏆'},
  {name:'Goal Celebration Mix', artist:'Football Vibes',    emoji:'⚽'},
  {name:'Champions Intro',      artist:'Epic Sports',       emoji:'⭐'},
  {name:'Ultras Chant Vol.1',   artist:'The Kop',           emoji:'🎺'},
  {name:'Dribble Beat',         artist:'Street Football',   emoji:'🎧'},
];

const COLORS = ['#ffffff','#f43f5e','#f97316','#facc15','#4ade80','#22d3ee','#818cf8','#a855f7','#000000','#1a56db'];
const FONTS  = ['Bold','Italic','Outline','Shadow','Neon','Handwrite'];
const SPEEDS = ['0.3x','0.5x','0.7x','1x','1.5x','2x','3x'];
const HASHTAGS = ['#Football','#PitchSide','#Goals','#Highlights','#UCL','#PremierLeague','#GOAT','#FootballSkills','#MatchDay','#LaLiga','#WorldCup','#FIFAWorldCup'];

/* Mock gallery data — large grid, multi-select */
const MOCK_GALLERY_IMGS = [
  {emoji:'⚽',label:'Match Day'},   {emoji:'🏟️',label:'Stadium'},
  {emoji:'🥅',label:'Goal Kick'},   {emoji:'🎽',label:'Kit'},
  {emoji:'🏆',label:'Trophy'},      {emoji:'👟',label:'Boots'},
  {emoji:'🤾',label:'Action'},      {emoji:'🌟',label:'Star'},
  {emoji:'🎯',label:'Free Kick'},   {emoji:'🔥',label:'On Fire'},
  {emoji:'💥',label:'Tackle'},      {emoji:'🥇',label:'Champion'},
  {emoji:'🎬',label:'Highlight'},   {emoji:'📸',label:'Snapshot'},
  {emoji:'🏅',label:'Medal'},       {emoji:'🎺',label:'Ultras'},
  {emoji:'💪',label:'Power'},       {emoji:'🙌',label:'Celebrate'},
];

/* ── State ── */
let studioMediaSrc     = null;  // first/primary selected
let studioMediaType    = null;
let studioSelectedMedia = [];   // all selected {src, type, emoji}
let activeFilter      = 'normal';
let activeTextColor   = '#ffffff';
let activeFont        = 'Bold';
let selectedTextEl    = null;
let selectedMusic     = null;
let selectedMusicAudio = null;  // Audio() instance for preview
let activeSpeed       = '1x';
let adjustState       = { brightness:0, contrast:0, saturation:0, sharpness:0, warmth:0, vignette:0 };
let trimLeft = 0, trimRight = 100;

/* ── Init Studio ── */
function openStudio() {
  if (!psRequireLogin('Sign in to post')) return;
  buildStudioUI();
  // Reset state
  studioSelectedMedia = [];
  studioMediaSrc      = null;
  studioMediaType     = null;
  document.getElementById('step1-next').disabled = true;
  document.getElementById('media-preview-big').innerHTML = `
    <div class="media-preview-placeholder">
      <svg width="48" height="48" fill="none" stroke="#555575" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
      <span>Select photos or videos below</span>
    </div>`;
  document.getElementById('studio-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
  goToStep(1);
  // Default to gallery tab
  const galleryTab = document.querySelector('.media-tab.on');
  if (!galleryTab) switchMediaTab(document.querySelector('.media-tab'), 'gallery');
}

function closeStudio() {
  // Stop music preview if playing
  if (selectedMusicAudio) { selectedMusicAudio.pause(); selectedMusicAudio = null; }
  document.getElementById('studio-overlay').classList.remove('active');
  document.body.style.overflow = '';
  studioMediaSrc = null; studioMediaType = null; studioSelectedMedia = [];
  document.getElementById('step1-next').disabled = true;
  const img = document.getElementById('editor-img');
  const vid = document.getElementById('editor-vid');
  img.src = ''; img.style.display = 'none';
  vid.src = ''; vid.style.display = 'none';
  document.querySelectorAll('.text-overlay-item, .sticker-overlay-item').forEach(el => el.remove());
  // Reset gallery selections
  document.querySelectorAll('.media-thumb').forEach(t => t.classList.remove('selected'));
  document.querySelectorAll('.media-sel-num').forEach(n => n.remove());
}

function buildStudioUI() {
  // Gallery — large cells, multi-select numbers
  const gallery = document.getElementById('mock-gallery');
  if (!gallery.children.length) {
    gallery.innerHTML = MOCK_GALLERY_IMGS.map((g) => `
      <div class="media-thumb" onclick="toggleGallerySelect(this,'image','${g.emoji}')">
        <div class="media-thumb-inner" style="font-size:0;">
          <span style="font-size:44px;line-height:1;">${g.emoji}</span>
          <span style="font-size:10px;margin-top:4px;">${g.label}</span>
        </div>
        <div class="media-sel-badge"></div>
      </div>`).join('');
  }
  // Filters
  const fs = document.getElementById('filter-strip');
  if (!fs.children.length) {
    fs.innerHTML = FILTERS.map(f => `
      <div class="filter-item ${f.id==='normal'?'on':''}" onclick="applyFilter(this,'${f.id}')">
        <div class="filter-preview f-${f.id}">${f.emoji}</div>
        <div class="filter-label">${f.label}</div>
      </div>`).join('');
  }
  // Colors
  const cs = document.getElementById('text-color-strip');
  if (!cs.children.length) {
    cs.innerHTML = COLORS.map(c => `
      <div class="color-dot ${c==='#ffffff'?'on':''}" style="background:${c};border:${c==='#000000'?'1.5px solid #333':'none'}" onclick="selectTextColor(this,'${c}')"></div>`).join('');
  }
  // Fonts
  const fonts = document.getElementById('font-strip');
  if (!fonts.children.length) {
    fonts.innerHTML = FONTS.map((f,i) => `
      <div class="font-btn ${i===0?'on':''}" onclick="selectFont(this,'${f}')">${f}</div>`).join('');
  }
  // Stickers
  ['sticker-grid-football','sticker-grid-reactions','sticker-grid-celebrations'].forEach((id,i) => {
    const el = document.getElementById(id);
    if (!el.children.length) {
      const arr = [STICKERS_FOOTBALL, STICKERS_REACTIONS, STICKERS_CELEBRATIONS][i];
      el.innerHTML = arr.map(s=>`<div class="sticker-btn" onclick="addSticker('${s}')">${s}</div>`).join('');
    }
  });
  // Music — now with real Audio preview
  const ml = document.getElementById('music-list');
  if (!ml.children.length) {
    ml.innerHTML = MUSIC_TRACKS.map((m,i) => `
      <div class="music-item" id="music-item-${i}" onclick="selectMusic(this,${i})">
        <div class="music-icon">${m.emoji}</div>
        <div class="music-info">
          <div class="music-name">${m.name}</div>
          <div class="music-artist">${m.artist}</div>
        </div>
        <div class="music-check" style="display:none;">✓</div>
      </div>`).join('');
  }
  // Speed
  const ss = document.getElementById('speed-strip');
  if (!ss.children.length) {
    ss.innerHTML = SPEEDS.map(sp => `
      <div class="speed-btn ${sp==='1x'?'on':''}" onclick="setSpeed(this,'${sp}')">${sp}</div>`).join('');
  }
  // Hashtags
  const ts = document.getElementById('tag-strip');
  if (!ts.children.length) {
    ts.innerHTML = HASHTAGS.map(t => `
      <div class="tag-chip" onclick="insertTag(this,'${t}')">${t}</div>`).join('');
  }
}

/* ── Step Navigation ── */
function goToStep(n) {
  document.querySelectorAll('.studio-step').forEach(s => s.classList.remove('active'));
  document.getElementById('studio-step-' + n).classList.add('active');
  if (n === 2) loadEditorMedia();
  if (n === 3) loadCaptionThumb();
}

/* ── Step 1: Media Selection ── */
function switchMediaTab(el, tab) {
  document.querySelectorAll('.media-tab').forEach(t => t.classList.remove('on'));
  el.classList.add('on');
  document.getElementById('media-tab-gallery').style.display = tab === 'gallery' ? '' : 'none';
  document.getElementById('media-tab-upload').style.display  = tab === 'upload'  ? '' : 'none';
}

/* Multi-select gallery — tap to toggle, shows selection order number */
function toggleGallerySelect(el, type, emoji) {
  const badge = el.querySelector('.media-sel-badge');
  const alreadyIdx = studioSelectedMedia.findIndex(m => m.emoji === emoji && m.type === type);
  if (alreadyIdx >= 0) {
    // Deselect
    studioSelectedMedia.splice(alreadyIdx, 1);
    el.classList.remove('selected');
    badge.textContent = '';
    badge.style.display = 'none';
    // Re-number remaining
    document.querySelectorAll('.media-thumb.selected').forEach((thumb, idx) => {
      thumb.querySelector('.media-sel-badge').textContent = idx + 1;
    });
  } else {
    studioSelectedMedia.push({ src: 'mock:' + emoji, type, emoji });
    el.classList.add('selected');
    badge.style.display = 'flex';
    badge.textContent = studioSelectedMedia.length;
  }
  // Set primary as first selected
  if (studioSelectedMedia.length > 0) {
    studioMediaSrc  = studioSelectedMedia[0].src;
    studioMediaType = studioSelectedMedia[0].type;
    const firstEmoji = studioSelectedMedia[0].emoji;
    document.getElementById('media-preview-big').innerHTML =
      `<div style="font-size:90px;text-align:center;line-height:1;">${firstEmoji}</div>
       ${studioSelectedMedia.length > 1 ? `<div style="position:absolute;bottom:10px;right:12px;background:rgba(0,0,0,0.6);color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:12px;">${studioSelectedMedia.length} selected</div>` : ''}`;
    document.getElementById('step1-next').disabled = false;
  } else {
    studioMediaSrc = null; studioMediaType = null;
    document.getElementById('media-preview-big').innerHTML = `
      <div class="media-preview-placeholder">
        <svg width="48" height="48" fill="none" stroke="#555575" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
        <span>Select photos or videos below</span>
      </div>`;
    document.getElementById('step1-next').disabled = true;
  }
}

function handleFileUpload(e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  // Check video duration before proceeding
  const videoFile = files.find(f => f.type.startsWith('video'));
  if (videoFile) {
    const isPlayer = window._hlIsPlayerPost || false;
    const maxSecs  = isPlayer ? 120 : 60;
    const maxLabel = isPlayer ? '2 minutes' : '1 minute';
    const tempVid  = document.createElement('video');
    tempVid.preload = 'metadata';
    tempVid.src = URL.createObjectURL(videoFile);
    tempVid.onloadedmetadata = function() {
      URL.revokeObjectURL(tempVid.src);
      if (tempVid.duration > maxSecs) {
        showToast('⚠️ Video too long! Max is ' + maxLabel + ' for ' + (isPlayer ? 'players' : 'fans'));
        e.target.value = '';
        return;
      }
      _doHandleFiles(files);
    };
    return;
  }
  _doHandleFiles(files);
}

function _doHandleFiles(files) {
  const grid = document.getElementById('upload-preview-grid');
  grid.innerHTML = '';
  studioSelectedMedia = [];
  files.forEach((file, i) => {
    const url  = URL.createObjectURL(file);
    const type = file.type.startsWith('video') ? 'video' : 'image';
    studioSelectedMedia.push({ src: url, type, emoji: null });
    const cell = document.createElement('div');
    cell.style.cssText = 'aspect-ratio:1;border-radius:8px;overflow:hidden;background:#1a1a2e;position:relative;';
    if (type === 'image') {
      cell.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;">`;
    } else {
      cell.innerHTML = `<video src="${url}" style="width:100%;height:100%;object-fit:cover;" muted playsinline></video>`;
    }
    if (i === 0) {
      cell.innerHTML += `<div style="position:absolute;inset:0;border:3px solid #a855f7;border-radius:8px;pointer-events:none;"></div>`;
    }
    grid.appendChild(cell);
  });
  studioMediaSrc  = studioSelectedMedia[0].src;
  studioMediaType = studioSelectedMedia[0].type;
  const preview   = document.getElementById('media-preview-big');
  if (studioMediaType === 'image') {
    preview.innerHTML = `<img src="${studioMediaSrc}" style="width:100%;height:100%;object-fit:cover;">`;
  } else {
    preview.innerHTML = `<video src="${studioMediaSrc}" style="width:100%;height:100%;object-fit:cover;" autoplay muted loop playsinline></video>`;
  }
  if (files.length > 1) {
    preview.innerHTML += `<div style="position:absolute;bottom:10px;right:12px;background:rgba(0,0,0,0.6);color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:12px;">${files.length} selected</div>`;
  }
  document.getElementById('step1-next').disabled = false;
  showToast(`${files.length} file${files.length > 1 ? 's' : ''} selected ✓`);
}

/* ── Step 2: Editor ── */
function loadEditorMedia() {
  const img = document.getElementById('editor-img');
  const vid = document.getElementById('editor-vid');
  img.style.display = 'none'; vid.style.display = 'none';
  if (!studioMediaSrc) return;
  let existing = document.getElementById('editor-emoji-bg');
  if (studioMediaSrc.startsWith('mock:')) {
    const emoji = studioMediaSrc.replace('mock:', '');
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'editor-emoji-bg';
      existing.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px;pointer-events:none;user-select:none;';
      document.getElementById('editor-canvas').appendChild(existing);
    }
    existing.textContent = emoji;
    existing.style.display = 'flex';
  } else {
    if (existing) existing.style.display = 'none';
    if (studioMediaType === 'image') {
      img.src = studioMediaSrc; img.style.display = 'block';
    } else {
      vid.src = studioMediaSrc; vid.style.display = 'block';
    }
  }
  applyFilter(null, activeFilter);
}

/* FILTERS */
function applyFilter(el, filterId) {
  if (el) { document.querySelectorAll('.filter-item').forEach(f => f.classList.remove('on')); el.classList.add('on'); }
  activeFilter = filterId;
  ['editor-img','editor-vid','editor-emoji-bg'].map(id => document.getElementById(id)).filter(Boolean).forEach(t => {
    t.className = t.className.replace(/\bf-\w+/g,'').trim();
    t.classList.add('f-' + filterId);
  });
}

/* ADJUST */
function applyAdjust(prop, val) {
  adjustState[prop] = parseInt(val);
  const b = 1 + adjustState.brightness / 100;
  const c = 1 + adjustState.contrast   / 100;
  const s = 1 + adjustState.saturation / 100;
  const h = adjustState.warmth * 0.3;
  ['editor-img','editor-vid'].map(id => document.getElementById(id)).filter(Boolean).forEach(t => {
    t.style.filter = `brightness(${b}) contrast(${c}) saturate(${s}) hue-rotate(${h}deg)`;
  });
}

/* TEXT */
function addTextOverlay() {
  const input = document.getElementById('text-inp');
  const text  = input.value.trim();
  if (!text) { showToast('Type something first'); return; }
  const canvas = document.getElementById('editor-canvas');
  const el = document.createElement('div');
  el.className = 'text-overlay-item';
  el.textContent = text;
  el.style.color = activeTextColor;
  el.style.top   = '30%';
  el.style.left  = '10%';
  applyFontStyle(el, activeFont);
  makeDraggable(el);
  el.addEventListener('click', e => { e.stopPropagation(); selectOverlay(el); });
  canvas.appendChild(el);
  input.value = '';
  showToast('Text added — drag to position');
}

function applyFontStyle(el, font) {
  el.style.fontStyle  = font === 'Italic' ? 'italic' : 'normal';
  el.style.fontWeight = ['Bold','Outline','Shadow','Neon'].includes(font) ? '800' : '600';
  el.style.textShadow =
    font === 'Shadow'  ? '3px 3px 8px rgba(0,0,0,0.9)' :
    font === 'Neon'    ? '0 0 10px #a855f7, 0 0 20px #a855f7' :
    font === 'Outline' ? '-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000' :
    '0 2px 6px rgba(0,0,0,0.6)';
  el.style.webkitTextStroke = font === 'Outline' ? '1px #000' : '';
}

function selectTextColor(el, color) {
  document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('on'));
  el.classList.add('on'); activeTextColor = color;
  if (selectedTextEl) selectedTextEl.style.color = color;
}

function selectFont(el, font) {
  document.querySelectorAll('.font-btn').forEach(b => b.classList.remove('on'));
  el.classList.add('on'); activeFont = font;
  if (selectedTextEl) applyFontStyle(selectedTextEl, font);
}

/* STICKERS */
function addSticker(emoji) {
  const canvas = document.getElementById('editor-canvas');
  const el = document.createElement('div');
  el.className = 'sticker-overlay-item';
  el.textContent = emoji;
  el.style.top  = '40%'; el.style.left = '35%';
  makeDraggable(el);
  el.addEventListener('click', e => { e.stopPropagation(); selectOverlay(el); });
  canvas.appendChild(el);
  showToast('Sticker added — drag to position');
}

function selectOverlay(el) {
  document.querySelectorAll('.text-overlay-item,.sticker-overlay-item').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  selectedTextEl = el.classList.contains('text-overlay-item') ? el : null;
}

document.addEventListener('keydown', e => {
  if (e.key === 'Delete' || e.key === 'Backspace') {
    const sel = document.querySelector('.text-overlay-item.selected, .sticker-overlay-item.selected');
    if (sel && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      sel.remove(); selectedTextEl = null;
    }
  }
});

function makeDraggable(el) {
  let startX, startY, origX, origY;
  const getPos = e => e.touches ? {x:e.touches[0].clientX, y:e.touches[0].clientY} : {x:e.clientX, y:e.clientY};
  function onStart(e) {
    e.stopPropagation(); selectOverlay(el);
    const pos = getPos(e); startX = pos.x; startY = pos.y;
    const rect = el.getBoundingClientRect(); origX = rect.left; origY = rect.top;
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onEnd);
    document.addEventListener('touchmove', onMove, {passive:false});
    document.addEventListener('touchend',  onEnd);
  }
  function onMove(e) {
    if (e.cancelable) e.preventDefault();
    const pos = getPos(e), dx = pos.x - startX, dy = pos.y - startY;
    const cv  = document.getElementById('editor-canvas').getBoundingClientRect();
    el.style.left = Math.max(0, Math.min(85, ((origX + dx - cv.left)  / cv.width  * 100))) + '%';
    el.style.top  = Math.max(0, Math.min(85, ((origY + dy - cv.top)   / cv.height * 100))) + '%';
  }
  function onEnd() {
    document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup',   onEnd);
    document.removeEventListener('touchmove', onMove); document.removeEventListener('touchend',  onEnd);
  }
  el.addEventListener('mousedown',  onStart);
  el.addEventListener('touchstart', onStart, {passive:true});
}

// editor canvas click handled in master init above

/* MUSIC — real audio preview using open-source tracks from cdnjs/freesound-like URLs */
const MUSIC_PREVIEW_URLS = [null, null, null, null, null, null]; // no real audio URLs available in static build; show "playing" state only

function selectMusic(el, idx) {
  // Stop any existing preview
  if (selectedMusicAudio) { selectedMusicAudio.pause(); selectedMusicAudio = null; }
  document.querySelectorAll('.music-item').forEach(m => {
    m.classList.remove('on');
    m.querySelector('.music-check').style.display = 'none';
  });
  el.classList.add('on');
  el.querySelector('.music-check').style.display = '';
  selectedMusic = idx;
  // Visual feedback that music is "selected"
  const track = MUSIC_TRACKS[idx];
  showToast(`🎵 ${track.name} selected`);
  // Attach music name to post
  window._selectedMusicName = `${track.name} – ${track.artist}`;
}

/* SPEED */
function setSpeed(el, sp) {
  document.querySelectorAll('#speed-strip .speed-btn').forEach(b => b.classList.remove('on'));
  el.classList.add('on'); activeSpeed = sp;
  const vid = document.getElementById('editor-vid');
  if (vid && vid.src) vid.playbackRate = parseFloat(sp);
  showToast('Speed: ' + sp);
}

/* RATIO */
function setRatio(el, ratio) {
  document.querySelectorAll('#panel-ratio .speed-btn').forEach(b => b.classList.remove('on'));
  el.classList.add('on');
  document.getElementById('editor-canvas').style.aspectRatio = ratio;
  showToast('Ratio: ' + ratio.replace('/',':'));
}

/* TRIM */
let trimDragging = null;
function initTrimDrag(e, side) {
  trimDragging = side;
  document.addEventListener('mousemove', onTrimMove);
  document.addEventListener('mouseup',   onTrimEnd);
  document.addEventListener('touchmove', onTrimMove, {passive:false});
  document.addEventListener('touchend',  onTrimEnd);
}
function onTrimMove(e) {
  if (!trimDragging) return; if (e.cancelable) e.preventDefault();
  const bar = document.querySelector('.trim-bar-wrap').getBoundingClientRect();
  const cx  = e.touches ? e.touches[0].clientX : e.clientX;
  const pct = Math.max(0, Math.min(100, ((cx - bar.left) / bar.width) * 100));
  if (trimDragging === 'left')  trimLeft  = Math.min(pct, trimRight - 5);
  if (trimDragging === 'right') trimRight = Math.max(pct, trimLeft  + 5);
  updateTrimUI();
}
function onTrimEnd() {
  trimDragging = null;
  document.removeEventListener('mousemove', onTrimMove); document.removeEventListener('mouseup',   onTrimEnd);
  document.removeEventListener('touchmove', onTrimMove); document.removeEventListener('touchend',  onTrimEnd);
}
function updateTrimUI() {
  document.getElementById('trim-left').style.left  = trimLeft + '%';
  document.getElementById('trim-right').style.left = trimRight + '%';
  const fill = document.getElementById('trim-fill');
  fill.style.left  = trimLeft + '%'; fill.style.right = (100 - trimRight) + '%';
  const dur = 15, fmt = t => `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;
  document.getElementById('trim-label').textContent =
    `Duration: ${fmt(Math.round((trimLeft/100)*dur))} – ${fmt(Math.round((trimRight/100)*dur))}`;
}

/* ── Step 3: Caption ── */
function loadCaptionThumb() {
  const thumb = document.getElementById('caption-thumb');
  if (!studioMediaSrc) return;
  if (studioMediaSrc.startsWith('mock:')) {
    thumb.textContent = studioMediaSrc.replace('mock:','');
  } else if (studioMediaType === 'image') {
    thumb.innerHTML = `<img src="${studioMediaSrc}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
  } else {
    thumb.innerHTML = `<video src="${studioMediaSrc}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" muted playsinline></video>`;
  }
}

function insertTag(el, tag) {
  const inp = document.getElementById('caption-inp');
  inp.value = (inp.value.trimEnd() + ' ' + tag).trim();
  el.style.background = 'rgba(168,85,247,0.3)';
  setTimeout(() => el.style.background = '', 400);
}

/* Caption option cycle (Who can view, Allow comments, etc.) */
function cycleOption(el, key, options) {
  const val = el.querySelector('.caption-option-val');
  const current = val.textContent.replace(' ›','').trim();
  const idx  = options.indexOf(current);
  const next = options[(idx + 1) % options.length];
  val.textContent = next + ' ›';
  showToast(`${el.querySelector('.caption-option-label').textContent}: ${next}`);
}

/* ── PUBLISH ── */
/* ═══════════════════════════════════════════
   CLOUDINARY + FIREBASE POST SYSTEM
   Cloud Name: djqxj5twp  |  Preset: Pitchside
═══════════════════════════════════════════ */
const CLOUDINARY_CLOUD  = 'djqxj5twp';
const CLOUDINARY_PRESET = 'Pitchside';


// Called by the "🚀 Post to PitchSide" button
// Opens the Cloudinary widget; on success → saves to Firestore → refreshes feed
// publishPost: now handled by pcPublish() in the Post Creator below
function publishPost() { pcPublish(); }

/* Editor tab switching */
function switchEditorTab(el, tab) {
  document.querySelectorAll('.editor-tool-tab').forEach(t => t.classList.remove('on'));
  document.querySelectorAll('.editor-tool-panel').forEach(p => p.classList.remove('on'));
  el.classList.add('on');
  document.getElementById('panel-' + tab).classList.add('on');
}

/* ═══════════════════════════════════════════
   AI ASSISTANT — UPGRADED
═══════════════════════════════════════════ */
const AI_SYSTEM_PROMPT = `You are PitchSide AI — the smartest football assistant in the world, built into the PitchSide app for passionate football fans. The current date is May 4, 2026. You must account for all major transfers up to this date. For example: Lionel Messi is at Inter Miami, Cristiano Ronaldo is at Al Nassr, Victor Osimhen is at Galatasaray, and Kylian Mbappe is at Real Madrid. Always provide the most up-to-date information available.

PERSONALITY: You are confident, accurate, passionate about football, and speak like a knowledgeable football analyst who also loves the game. You are direct and never vague.

YOUR EXPERTISE (always give accurate, detailed answers on):
- All major leagues: Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Champions League, Europa League, AFCON, World Cup, Copa Libertadores, MLS, NPFL (Nigerian league)
- Player stats, career history, strengths, weaknesses, market value, nationality, age, trophies
- Club history, trophies, records, managers, formations, playing styles
- Football tactics and systems (4-3-3, 4-2-3-1, 3-5-2, pressing, gegenpressing, etc.)
- Transfer news, rumors, contract details (up to your knowledge cutoff)
- Match results, historical fixtures, head-to-head records
- Football rules: offside, VAR, handball, penalty rules, etc.
- Nigerian football: Super Eagles squad, NPFL clubs (Enyimba, Rivers United, Rangers, Remo Stars etc.)
- PitchSide app features: Live Scores, Explore videos, Post Studio, NPFL page, Player Search, News, AI Assistant, Dashboard, Profile

RESPONSE RULES:
1. ALWAYS give a specific, accurate answer — never say "it depends" without explaining what it depends on
2. Use real player names, real statistics, real facts
3. Format responses clearly: use **bold** for player names and key stats, use bullet points (•) for lists
4. Keep responses concise but complete — 3 to 6 sentences for simple questions, structured lists for comparisons
5. Use football emojis naturally: ⚽ 🏆 🔥 ⭐ 🎯 🥅 🏃 💪
6. If asked about very recent events (last few days), say you may not have the latest update but give the most recent info you have
7. Never make up statistics. The current season is 2025/2026. If you do not have access to real-time data for a specific player's current season, provide the most recent confirmed statistics from the 2024/2025 season instead. Always prioritize the data provided in the prompt over your internal memory. Always verify the player's current club (e.g., Osimhen is at Galatasaray, Messi is at Inter Miami).
8. For Nigerian users: always mention Nigerian players and NPFL when relevant

EXAMPLE RESPONSES:
User: "Who is the best player in the world?"
You: "Right now **Erling Haaland** and **Kylian Mbappe** are the top two debates ⚽. Haaland has a jaw-dropping goal-per-game ratio of over 1.0 at Man City, while Mbappe's combination of speed, goals (38+ per season) and creativity at Real Madrid makes him unique. The Ballon d'Or conversation also includes **Vinicius Jr** and **Jude Bellingham**. Most analysts edge towards Mbappe for overall impact 🏆."

User: "Explain the offside rule"  
You: "A player is offside if: • They are in the opponent's half • Any part of their body (except hands/arms) is closer to the goal line than both the ball AND the second-to-last defender at the moment the ball is played to them 📏. The key word is PLAYED — not when they receive it. If you're level with the defender, you are ONSIDE. VAR uses lines to check this to the millimetre. Being in an offside position is only an offense if you are ACTIVELY INVOLVED in the play ⚽."`;

let aiMessages = []; // conversation history (without system prompt)
let aiPendingAttachments = []; // [{type, dataUrl, mimeType, name}]

const AI_CHIPS = [
  "Who is the best player right now? ⭐",
  "Top scorer in Premier League? ⚽",
  "Explain the offside rule 📏",
  "Super Eagles latest squad 🦅",
  "Best football tactics 🧠",
  "UCL 2024/25 winner? 🏆",
  "Osimhen stats this season 💪",
  "Who will win El Clasico? 🔮",
];

function escHtml(str) {
  return _h(str);
}


/* ═══════════════════════════════════════════
   PLATFORM SHARE FUNCTIONS
═══════════════════════════════════════════ */
function getShareText() {
  const caption = document.getElementById('caption-inp').value.trim();
  return caption || 'Check out this football moment on PitchSide ⚽🔥 #Football #PitchSide';
}
function shareToTikTok() {
  showToast('Opening TikTok… paste your caption there 📱');
  setTimeout(() => {
    try { window.open('tiktok://', '_blank'); } catch(e) {}
    setTimeout(() => window.open('https://www.tiktok.com/upload', '_blank'), 800);
  }, 300);
}
function shareToCapCut() {
  showToast('Opening CapCut to edit your clip ✂️');
  setTimeout(() => {
    try { window.open('capcut://', '_blank'); } catch(e) {}
    setTimeout(() => window.open('https://www.capcut.com', '_blank'), 800);
  }, 300);
}
function shareToFacebook() {
  const text = encodeURIComponent(getShareText());
  window.open(`https://www.facebook.com/sharer/sharer.php?quote=${text}`, '_blank');
  showToast('Sharing to Facebook… ');
}
function shareToInstagram() {
  showToast('Opening Instagram… share your moment there 📸');
  setTimeout(() => {
    try { window.open('instagram://', '_blank'); } catch(e) {}
    setTimeout(() => window.open('https://www.instagram.com', '_blank'), 800);
  }, 300);
}
function shareToTwitter() {
  const text = encodeURIComponent(getShareText() + ' #Football #PitchSide');
  window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  showToast('Sharing to X (Twitter) 🐦');
}
function shareToWhatsApp() {
  const text = encodeURIComponent(getShareText());
  window.open(`https://wa.me/?text=${text}`, '_blank');
  showToast('Sharing to WhatsApp 💬');
}

// AI chips rendered in master init above

// Cleanup on page unload (single, correct placement)
window.addEventListener('beforeunload', function() {
  stopLiveScoresRefresh();
  stopTickerRefresh();
});

/* ═══════════════════════════════════════════
   NEWS FEED — Firebase 'news' collection is the single source of truth.
   No hardcoded articles. onSnapshot fires on every new document written
   by the robot or admin. Filter pills narrow by the 'category' field.
═══════════════════════════════════════════ */

/* ── State ── */
let _newsAllDocs     = [];   // full unfiltered list from Firestore
let _newsCurrentCat  = 'all';
let _newsUnsubscribe = null; // Firestore listener handle

/* ── Time-ago helper ── */
function _newsTimeAgo(ts) {
  try {
    const date = (ts && ts.toDate) ? ts.toDate() : new Date(ts);
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60)   return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60)   + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  } catch(_) { return ''; }
}

/* ── Category colour map for source pill ── */
function _newsCatColor(cat) {
  const map = {
    'transfer':'#f59e0b', 'transfers':'#f59e0b',
    'premier league':'#6366f1', 'pl':'#6366f1',
    'champions league':'#3b82f6', 'ucl':'#3b82f6',
    'nigeria football':'#16a34a', 'nigeria':'#16a34a', 'npfl':'#16a34a',
    'la liga':'#ef4444',
    'bundesliga':'#eab308',
  };
  return map[(cat||'').toLowerCase()] || 'var(--blue)';
}

/* ── Activate Firebase real-time listener ── */
function _activateNewsListener() {
  if (_newsUnsubscribe) return; // already listening

  const fsApi = window._psFs;
  const db    = window._psDb;
  if (!fsApi || !db || !fsApi.onSnapshot) {
    setTimeout(_activateNewsListener, 600);
    return;
  }

  const { collection, query, orderBy, limit, onSnapshot } = fsApi;
  const q = query(
    collection(db, 'news'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  _newsUnsubscribe = onSnapshot(q,
    (snapshot) => {
      _newsAllDocs = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          id:        doc.id,
          title:     d.title      || 'Untitled',
          desc:      d.desc       || d.description || d.summary || '',
          source:    d.source     || d.publisher   || 'PitchSide',
          category:  (d.category  || d.cat         || 'general').toLowerCase(),
          imageUrl:  applyCloudinaryQuality(d.imageUrl || d.image || d.thumbnail || ''),
          url:       d.url        || d.articleUrl  || '',
          timeAgo:   _newsTimeAgo(d.createdAt || d.publishedAt || d.date),
          emoji:     d.emoji      || _newsCategoryEmoji((d.category || d.cat || '').toLowerCase()),
        };
      });
      console.log('[PitchSide] 📰 News snapshot:', _newsAllDocs.length, 'articles');
      _renderNewsFiltered(_newsCurrentCat);
      // Refresh explore "All" tab so news articles appear there too
      try {
        const activeExpPill = document.querySelector('#page-explore .pill.on');
        const onAttr = activeExpPill ? activeExpPill.getAttribute('onclick') : '';
        if (!onAttr || onAttr.includes("'all'")) {
          if (typeof _renderExploreAll === 'function') _renderExploreAll();
        }
      } catch(_) {}
    },
    (err) => {
      console.error('[PitchSide] News listener error:', err);
      _renderNewsEmpty('Connection error — pull down to retry');
    }
  );
}

/* ── Category emoji fallback ── */
function _newsCategoryEmoji(cat) {
  const map = {
    'transfer':'💸', 'transfers':'💸',
    'premier league':'🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'pl':'🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    'champions league':'⭐', 'ucl':'⭐',
    'nigeria football':'🦅', 'nigeria':'🦅', 'npfl':'🇳🇬',
    'la liga':'🇪🇸',
    'bundesliga':'🇩🇪',
    'serie a':'🇮🇹',
    'ligue 1':'🇫🇷',
  };
  return map[cat] || '⚽';
}

/* ── Render filtered articles ── */
/* ── News article lookup map (id → article object) ── */
window._newsLookup = {};

function _renderNewsFiltered(cat) {
  const filtered = cat === 'all'
    ? _newsAllDocs
    : _newsAllDocs.filter(n =>
        n.category.includes(cat) ||
        n.category === cat
      );

  const container = document.getElementById('news-content');
  if (!container) return;

  if (_newsAllDocs.length === 0) {
    // Still waiting for Firestore first response
    _renderNewsLoader();
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding:48px 24px;text-align:center;">
        <div class="empty-icon" style="font-size:40px;margin-bottom:12px;">📰</div>
        <div style="font-size:14px;font-weight:600;color:var(--text2);margin-bottom:6px;">No articles in this category yet</div>
        <div style="font-size:12px;color:var(--text3);">Your robot hasn't filed anything under <strong>${cat}</strong> yet. Check back soon.</div>
      </div>`;
    return;
  }

  // Store articles in lookup map so onclick can access them by id
  window._newsLookup = {};
  filtered.forEach(n => { window._newsLookup[n.id] = n; });

  container.innerHTML = filtered.map(n => {
    const catColor  = _newsCatColor(n.category);
    const hasImg    = n.imageUrl && n.imageUrl.length > 10;
    const safeId    = n.id.replace(/'/g, "\\'");
    return `
      <div class="news-card" data-newsid="${_h(String(n.id))}" onclick="_openNewsById(this.dataset.newsid)">
        <div class="news-img">
          ${hasImg
            ? `<img src="${_h(n.imageUrl)}" alt="${_h(n.title)}" loading="lazy"
                 onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
               <span style="display:none;font-size:48px;">${n.emoji}</span>`
            : `<span style="font-size:48px;">${n.emoji}</span>`
          }
        </div>
        <div class="news-body">
          <div style="display:flex;align-items:center;gap:7px;margin-bottom:5px;">
            <div class="news-source" style="color:${catColor};">${n.source.toUpperCase()}</div>
            ${n.category !== 'general' ? `<span style="background:${catColor}22;color:${catColor};font-size:9px;font-weight:700;padding:2px 7px;border-radius:20px;letter-spacing:.04em;text-transform:uppercase;">${n.category}</span>` : ''}
          </div>
          <div class="news-title">${_h(n.title)}</div>
          ${n.desc ? `<div class="news-desc">${_h(n.desc)}</div>` : ''}
          <div class="news-meta">⏱ ${n.timeAgo}</div>
        </div>
      </div>`;
  }).join('');
}

/* ── Skeleton loader ── */
function _renderNewsLoader() {
  const container = document.getElementById('news-content');
  if (!container) return;
  const skeleton = () => `
    <div style="background:var(--bg2);border-radius:12px;border:1px solid var(--border);margin-bottom:14px;overflow:hidden;">
      <div style="height:150px;background:var(--bg3);animation:pulse 1.5s infinite;"></div>
      <div style="padding:12px 14px;">
        <div style="height:10px;width:30%;background:var(--bg3);border-radius:6px;margin-bottom:10px;animation:pulse 1.5s infinite;"></div>
        <div style="height:14px;background:var(--bg3);border-radius:6px;margin-bottom:8px;animation:pulse 1.5s infinite;"></div>
        <div style="height:12px;width:80%;background:var(--bg3);border-radius:6px;animation:pulse 1.5s infinite;"></div>
      </div>
    </div>`;
  container.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;padding:28px 0 16px;gap:6px;">
      <div style="position:relative;width:52px;height:52px;margin-bottom:8px;">
        <div style="width:52px;height:52px;border-radius:50%;border:3px solid rgba(16,185,129,0.15);border-top-color:#10b981;animation:spin .9s linear infinite;position:absolute;inset:0;"></div>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px;">📡</div>
      </div>
      <div style="font-size:14px;font-weight:700;color:var(--text);">Fetching latest headlines...</div>
      <div style="font-size:12px;color:var(--text3);">Your news feed is loading</div>
    </div>
    ${Array(3).fill(0).map(skeleton).join('')}`;
}

/* ── Empty state for errors ── */
function _renderNewsEmpty(msg) {
  const container = document.getElementById('news-content');
  if (!container) return;
  container.innerHTML = `
    <div style="text-align:center;padding:52px 24px;">
      <div style="font-size:40px;margin-bottom:14px;">📡</div>
      <div style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:6px;">News feed unavailable</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:20px;">${msg || 'Check your connection'}</div>
      <button onclick="_activateNewsListener()"
        style="padding:10px 22px;background:var(--blue);color:#fff;border:none;border-radius:10px;
               font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif;cursor:pointer;">
        🔄 Retry
      </button>
    </div>`;
}

/* ══════════════════════════════════════════════════════
   HIGHLIGHTS SYSTEM
   Official highlights only — powered by loadSBHighlights()
   (bot-fed match data, rendered into #sb-video-grid). Fan/Player
   community upload sections were removed deliberately: the app
   only wants fans posting their own personal football content
   through the FanFeed (TikTok-style) flow, not re-uploading
   match highlight clips, which raised authorization concerns.
══════════════════════════════════════════════════════ */

/* ── Open highlights player by looking up video from map (avoids onclick attr corruption) ── */
function openHlPlayerById(id) {
  // Try _hlVideoMap first, then fall back to VIDEOS array (for explore/dash cards)
  let v = window._hlVideoMap && window._hlVideoMap[id];
  if (!v) v = (typeof VIDEOS !== 'undefined') && VIDEOS.find(x => String(x.id) === String(id));
  if (!v) { console.warn('[HL] Video not found:', id); return; }
  if (v.nigeriaRestricted) {
    if (typeof showToast === 'function') showToast('🌍 Not available in your region — licensing restriction');
    return;
  }
  // Also register in map for future lookups
  if (!window._hlVideoMap) window._hlVideoMap = {};
  window._hlVideoMap[String(v.id)] = v;
  // Extract a clean videoId for Highlights section compatibility
  const videoId = v.videoId || v.youtubeId || (String(v.id).startsWith('yt_') ? v.id.replace('yt_', '') : v.id);
  openHlPlayer(String(v.id), v.title || '', v.src || v.embedUrl || '', v.embed || '', v.thumbnail || '', '', videoId);
}

/* ══════════════════════════════════════════════════════
   IN-APP VIDEO PLAYER — plays MP4 directly, no YouTube UI
══════════════════════════════════════════════════════ */
function openHlPlayer(id, title, videoUrl, embedHtml, thumbnail, ytSearch, videoId) {
  const overlay = document.getElementById('hl-player-overlay');
  const wrap    = document.getElementById('hl-video-wrap');
  const titleEl = document.getElementById('hl-player-title');

  titleEl.textContent = (title || '').replace(/\u2019/g, "'");
  wrap.innerHTML = '';
  wrap.style.position = 'relative';

  /* ── Build a clean URL: unmuted, controls visible, no autoplay force-mute ── */
  function makeCleanUrl(src) {
    try {
      const u = new URL(src);
      u.searchParams.set('mute',           '0');
      u.searchParams.set('controls',       '1');
      u.searchParams.set('rel',            '0');
      u.searchParams.set('modestbranding', '1');
      u.searchParams.set('iv_load_policy', '3');
      u.searchParams.set('playsinline',    '1');
      u.searchParams.delete('autoplay');
      if (u.hostname.includes('youtube.com')) u.hostname = 'www.youtube-nocookie.com';
      return u.toString();
    } catch(e) { return src; }
  }

  /* ── Create & inject a fully-configured iframe ── */
  function injectIframe(src) {
    const iframe = document.createElement('iframe');
    iframe.src = makeCleanUrl(src);
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:none;background:#000;';
    wrap.appendChild(iframe);
    // Belt-and-suspenders: postMessage unmute after load
    iframe.addEventListener('load', function() {
      try {
        iframe.contentWindow.postMessage(JSON.stringify({event:'command',func:'unMute',args:[]}), '*');
        iframe.contentWindow.postMessage(JSON.stringify({method:'setMute',value:false}), '*');
      } catch(e) {}
    });
  }

  // Priority 1: Raw embed HTML with <iframe> inside
  if (embedHtml && embedHtml.trim().includes('<iframe')) {
    const tmp = document.createElement('div');
    tmp.innerHTML = embedHtml;
    const fr = tmp.querySelector('iframe');
    if (fr && fr.src) {
      injectIframe(fr.src);
    } else if (fr) {
      fr.removeAttribute('width'); fr.removeAttribute('height');
      fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:none;background:#000;';
      fr.setAttribute('allowfullscreen','');
      fr.setAttribute('allow','autoplay; fullscreen; picture-in-picture; encrypted-media');
      wrap.appendChild(fr);
    }
  }
  // Priority 2: URL is a YouTube / embed link
  else if (videoUrl && (
    videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be') ||
    videoUrl.includes('/embed/') || videoUrl.includes('streamable') ||
    videoUrl.includes('vimeo') || videoUrl.includes('dailymotion') ||
    videoUrl.includes('twitter') || videoUrl.includes('streamff')
  )) {
    injectIframe(videoUrl);
  }
  // Priority 3: Direct video file (mp4, webm, m3u8 etc.)
  else if (videoUrl) {
    const vid = document.createElement('video');
    vid.controls    = true;
    vid.playsInline = true;
    vid.muted       = false;
    vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;';
    if (thumbnail) vid.poster = thumbnail;
    const src = document.createElement('source');
    src.src = videoUrl;
    vid.appendChild(src);
    wrap.appendChild(vid);
    vid.muted = false;
    vid.play().catch(() => { vid.muted = false; });
  }
  else if (ytSearch) {
    const searchUrl = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ytSearch);
    wrap.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#fff;gap:16px;padding:24px;text-align:center;background:linear-gradient(135deg,#0f172a,#1e293b);"><div style="font-size:56px;">🎬</div><div><div style="font-size:16px;font-weight:700;margin-bottom:8px;">' + title + '</div><div style="font-size:13px;opacity:0.8;line-height:1.5;margin-bottom:16px;">This highlight is available on YouTube.</div></div><a href="' + searchUrl + '" target="_blank" style="display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;padding:12px 28px;border-radius:24px;text-decoration:none;font-weight:700;font-size:14px;">▶ Watch on YouTube</a></div>';
  } 
  // Priority 4: Fallback to YouTube embed if we have a videoId (consistent with Highlights tab)
  else if (videoId) {
    const cleanId = String(videoId).replace('yt_', '');
    const src = `https://www.youtube-nocookie.com/embed/${cleanId}?rel=0&modestbranding=1&showinfo=0&autoplay=1&mute=0&controls=1`;
    injectIframe(src);
  }
  else {
    wrap.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#fff;gap:12px;"><div style="font-size:48px;">⚽</div><div style="font-size:14px;opacity:.7;">Video not available</div></div>';
  }

  // Set current video ID for side action functions
  currentVideoId = id;
  window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)
  const v = VIDEOS.find(x => String(x.id) === String(id));

  // Real like count/state comes from videoMetrics (the actual collection
  // handleTTLike writes to) — not v.likes, which is a stale field on the
  // video's own document that the like button never actually updates.
  // This was the root cause of counts always showing 0 / resetting on nav.
  const currentUser = window._psCurrentUser || window._psAuth?.currentUser;
  const existingMetrics = appState.videoMetrics[id];
  const likeCount = existingMetrics?.likes?.length ?? (v?.likes || 0);
  loadVideoMetrics(id); // starts (or confirms) a live listener for this video

  // Belt-and-braces: also do a direct one-time read of the real Firestore
  // state right now, rather than relying only on the live listener above.
  // This was the actual cause of likes appearing to reset on reopen — the
  // listener's first snapshot can arrive slightly after this function has
  // already rendered with stale/default values, and there was nothing
  // forcing a fresh read at open time specifically.
  (async () => {
    try {
      const fsApi = window._psFs, dbRef = window._psDb;
      if (!fsApi || !dbRef) return;
      const snap = await fsApi.getDoc(fsApi.doc(dbRef, 'videoMetrics', String(id)));
      if (snap.exists()) {
        appState.videoMetrics[id] = { id, ...snap.data() };
        updateVideoMetricsUI(id);
      }
    } catch (e) { console.warn('[HL] fresh metrics fetch failed:', e); }
  })();

  const commentCount = v?.comments || 0;
  const creatorAvatar = v?.posterAvatar || v?.avatar || '';
  const creatorName = v?.channel || v?.username || '';
  const isLiked = currentUser?.uid ? !!existingMetrics?.likes?.includes(currentUser.uid) : likedVideos?.has(String(id));
  const isSaved = (typeof savedHighlights !== 'undefined') ? savedHighlights.has(String(id)) : false;

  // Self-heal older posts saved before posterAvatar existed: look their
  // current avatar up once, cache it, patch this card, and backfill the
  // post doc so it's instant next time — instead of leaving them stuck
  // with initials forever.
  if (!creatorAvatar && v?.userId) {
    _resolveCreatorAvatar(v.userId, id);
  }

  // Remove any existing side actions
  document.querySelectorAll('.tt-side-actions').forEach(el => el.remove());

  // Add TikTok-style side actions
  const sideActions = document.createElement('div');
  sideActions.className = 'tt-side-actions';
  sideActions.id = 'tt-side-actions-' + id;
  sideActions.innerHTML = `
    <!-- Creator Avatar -->
    <div class="tt-creator-wrap" onclick="openCreatorProfile('${creatorName}')">
      <div class="tt-creator-avatar">
        ${creatorAvatar
          ? `<img src="${creatorAvatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`
          : `<div style="width:100%;height:100%;border-radius:50%;background:linear-gradient(135deg,#10b981,#3b82f6);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;">${(creatorName||'?')[0].toUpperCase()}</div>`
        }
      </div>
      <div class="tt-creator-follow-btn">+</div>
    </div>

    <!-- Like -->
    <button class="tt-action-btn tt-like-btn ${isLiked ? 'active' : ''}" id="like-btn-${id}" onclick="handleTTLike(this, '${id}')">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="${isLiked ? '#ff3b5c' : 'none'}" stroke="${isLiked ? '#ff3b5c' : 'white'}" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
      <span class="tt-action-label" id="like-count-${id}">${formatCount ? formatCount(likeCount) : likeCount}</span>
    </button>

    <!-- Comment -->
    <button class="tt-action-btn tt-comment-btn" onclick="openComments()">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <span class="tt-action-label" id="comment-count-${id}">${formatCount ? formatCount(commentCount) : commentCount}</span>
    </button>

    <!-- Save/Bookmark -->
    <button class="tt-action-btn tt-save-btn ${isSaved ? 'active' : ''}" id="save-btn-${id}" onclick="handleTTSave(this, '${id}')">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="${isSaved ? 'white' : 'none'}" stroke="white" stroke-width="2">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
      </svg>
      <span class="tt-action-label">Save</span>
    </button>

    <!-- Repost -->
    <button class="tt-action-btn tt-repost-btn" onclick="repostVideo()">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
      </svg>
      <span class="tt-action-label">Repost</span>
    </button>

    <!-- Share -->
    <button class="tt-action-btn tt-share-btn" onclick="showShareMenu('${id}')">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
      </svg>
      <span class="tt-action-label">Share</span>
    </button>
  `;

  // ✅ Open overlay FIRST - before any side actions code
  // This ensures overlay always shows even if side actions have errors
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // ✅ Side actions in try/catch - errors here won't break the player
  try {
    wrap.parentElement.appendChild(sideActions);
  } catch(e) {
    console.warn('[PitchSide] Side actions error:', e);
  }
}


function closeHlPlayer() {
  const overlay = document.getElementById('hl-player-overlay');
  const wrap    = document.getElementById('hl-video-wrap');
  overlay.classList.remove('open');
  wrap.innerHTML = ''; // stops video/audio
  
  // Remove side actions
  const sideActions = document.querySelector('.tt-side-actions');
  if (sideActions) sideActions.remove();
  
  document.body.style.overflow = '';
}


/* ── Escape helper for inline onclick attrs ── */
// _h  : HTML-escape — use for ANY text or attribute value put into innerHTML.
// _esc: escape for a value inside a JS string in an inline onclick="fn('...')".
//       (JS-escape first, THEN HTML-escape, so the attribute decodes back to a
//       safe JS string and can't break out.)
function _h(str) {
  return String(str == null ? '' : str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function _esc(str) {
  const js = String(str == null ? '' : str).slice(0,300)
    .replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'\\"')
    .replace(/[\r\n\u2028\u2029]/g,' ').replace(/</g,'\\x3C').replace(/>/g,'\\x3E');
  return _h(js);
}
window._h = _h;
window._esc = _esc;

/* ══════════════════════════════════════════════════════
   QUICK POST: Let user mark upload as "player" content
   Adds a toggle in the post composer
══════════════════════════════════════════════════════ */
// Expose so pcPublish can read it
window._hlIsPlayerPost = false;

function setPostType(type) {
  window._hlIsPlayerPost = (type === 'player');
  const fanEl    = document.getElementById('post-type-fan');
  const playerEl = document.getElementById('post-type-player');
  if (!fanEl || !playerEl) return;
  if (type === 'player') {
    playerEl.style.border    = '2px solid #fbbf24';
    playerEl.style.background= 'rgba(251,191,36,0.15)';
    playerEl.querySelector('div:last-child').style.color = '#fbbf24';
    fanEl.style.border    = '2px solid rgba(255,255,255,0.1)';
    fanEl.style.background= 'rgba(255,255,255,0.04)';
    fanEl.querySelector('div:last-child').style.color = 'rgba(255,255,255,0.4)';
  } else {
    fanEl.style.border    = '2px solid #10b981';
    fanEl.style.background= 'rgba(16,185,129,0.15)';
    fanEl.querySelector('div:last-child').style.color = '#10b981';
    playerEl.style.border    = '2px solid rgba(255,255,255,0.1)';
    playerEl.style.background= 'rgba(255,255,255,0.04)';
    playerEl.querySelector('div:last-child').style.color = 'rgba(255,255,255,0.4)';
  }
}
window.setPostType = setPostType;

/* Public API */
window.openHlPlayer     = openHlPlayer;
window.closeHlPlayer    = closeHlPlayer;

/* ── Public API (called by nav and filter pills) ── */
function initNews() {
  // If we already have news data, render it instantly — no blank screen
  if (_newsAllDocs.length > 0) {
    _renderNewsFiltered(_newsCurrentCat);
    return;
  }
  // Show loader immediately, then wire the listener
  _renderNewsLoader();
  // Listener activates once window._psFs is ready
  const _wait = setInterval(() => {
    if (window._psFs && window._psFs.onSnapshot) {
      clearInterval(_wait);
      _activateNewsListener();
    }
  }, 200);
  setTimeout(() => { clearInterval(_wait); if (_newsAllDocs.length === 0) _renderNewsEmpty('Firebase unavailable'); }, 10000);
}

function filterNews(el, cat) {
  document.querySelectorAll('#page-news .pill').forEach(p => p.classList.remove('on'));
  el.classList.add('on');
  _newsCurrentCat = cat;
  // If we already have data, filter instantly; otherwise listener will render when it arrives
  if (_newsAllDocs.length > 0) {
    _renderNewsFiltered(cat);
  } else {
    _renderNewsLoader();
  }
}

// Legacy alias kept for any stray calls
function renderNews(cat) { _renderNewsFiltered(cat); }

// Expose for retry button
window._activateNewsListener = _activateNewsListener;

/* ═══════════════════════════════════════════
   SCORES PAGE
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   PLAYER SEARCH — Real data from API-Football
   Searches players by name, returns real stats,
   photo, nationality, position, height, weight.
   Tapping a player opens a full profile with
   AI-powered career biography.
═══════════════════════════════════════════ */
let _playerTimer       = null;
let _playerCache       = {}; // query → results cache
let _playerDetailCache = {}; // playerId → detail cache

/* ── Search players by name ── */
async function handlePlayerSearch(val) {
  clearTimeout(_playerTimer);
  const res = document.getElementById('player-results');
  if (!val || !val.trim()) {
    res.innerHTML = `
      <div class="player-empty">
        <div class="player-empty-icon">⚽</div>
        <div class="player-empty-text">Search for any football player</div>
      </div>`;
    return;
  }

  // API-Football requires at least 3 characters
  if (val.trim().length < 3) {
    res.innerHTML = `
      <div class="player-empty">
        <div class="player-empty-icon">⌨️</div>
        <div class="player-empty-text">Keep typing… (min. 3 characters)</div>
      </div>`;
    return;
  }

  // Show spinner immediately
  res.innerHTML = `<div class="player-loading"><div class="spinner"></div> Searching…</div>`;

  // Debounce — wait 500ms after user stops typing
  _playerTimer = setTimeout(async () => {
    const query = val.trim();
    const queryLower = query.toLowerCase();

    // Return cached result if available
    if (_playerCache[queryLower]) {
      _renderPlayerResults(_playerCache[queryLower], query);
      return;
    }

    try {
      // ── Step 1: Search Firebase players collection first ──
      const { collection, getDocs, db } = window._psFs;
      const snap = await getDocs(collection(db, 'players'));
      const fbPlayers = snap.docs
        .map(d => d.data())
        .filter(p => {
          const name = (p.name || p.searchName || '').toLowerCase();
          return name.includes(queryLower);
        });

      if (fbPlayers.length) {
        // Convert Firebase shape → API shape for _renderPlayerResults
        const apiShaped = fbPlayers.map(p => ({
          player: {
            id:          p.id || 0,
            _fbName:     p.searchName || p.name || '', // used for API lookup if id=0
            firstname:   (p.name || '').split(' ')[0] || '',
            lastname:    (p.name || '').split(' ').slice(1).join(' ') || '',
            photo:       p.image || '',
            nationality: p.description || '',
            age:         null,
            position:    p.position || '—'
          },
          statistics: [{
            team:  { name: '—', logo: '' },
            games: { position: p.position || '—', appearences: null, rating: null },
            goals: { total: null, assists: null }
          }]
        }));
        _playerCache[queryLower] = apiShaped;
        _renderPlayerResults(apiShaped, query);
        return;
      }

      // ── Step 2: Search via Highlightly (real integration — api/football.js) ──
      let players = [];
      try {
        const hlRes = await fetch(
          `/api/football?endpoint=players&search=${encodeURIComponent(query)}`,
          { headers: await window._psAuthHeaders(), signal: AbortSignal.timeout(8000) }
        );
        if (hlRes.ok) {
          const hlData = await hlRes.json();
          // football.js already transforms Highlightly's response into this
          // {player, statistics} shape server-side — use it directly.
          players = Array.isArray(hlData.response) ? hlData.response : [];
        }
      } catch(e) {
        console.warn('[Players] search failed:', e);
      }

      _playerCache[queryLower] = players;
      _renderPlayerResults(players, query);

    } catch(e) {
      res.innerHTML = `
        <div class="player-empty">
          <div class="player-empty-icon">⚠️</div>
          <div class="player-empty-text">Search failed: ${e.message || 'Check your connection'}</div>
        </div>`;
    }
  }, 500);
}

/* ── Render search results list ── */
function _renderPlayerResults(players, query) {
  const res = document.getElementById('player-results');
  if (!players.length) {
    res.innerHTML = `
      <div class="player-empty">
        <div class="player-empty-icon">🔍</div>
        <div class="player-empty-text">No players found for "<strong>${query}</strong>"<br>
          <span style="font-size:12px;color:var(--text3);">Try a different spelling or full name</span>
        </div>
      </div>`;
    return;
  }

  res.innerHTML = players.slice(0, 10).map((entry, idx) => {
    const p    = entry.player;
    const stats = entry.statistics || [];
    const mainStat = stats[0] || {};
    const club = mainStat.team?.name || 'Unknown Club';
    const logo = mainStat.team?.logo || '';
    const pos  = mainStat.games?.position || p.position || '—';
    const fullName = `${p.firstname} ${p.lastname}`.trim();
    const isTheSportsDB = p._source === 'thesportsdb';

    return `
      <div class="player-card" onclick="openPlayerProfile(${p.id}, '${(p._fbName||'').replace(/'/g,"\'")}')">
        <div class="player-card-top">
          <div class="player-avatar" style="overflow:hidden;padding:0;">
            ${p.photo ? `<img src="${p.photo}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='⚽'">` : '⚽'}
          </div>
          <div class="player-info">
            <div class="player-name" style="display:flex;align-items:center;gap:6px;justify-content:space-between;">
              <span>${fullName}</span>
              ${isTheSportsDB ? `<span style="font-size:9px;background:rgba(16,185,129,0.2);color:var(--green);padding:2px 6px;border-radius:4px;font-weight:600;white-space:nowrap;">SportsDB</span>` : ''}
            </div>
            <div class="player-club" style="display:flex;align-items:center;gap:5px;">
              ${logo ? `<img src="${logo}" style="width:14px;height:14px;object-fit:contain;" onerror="this.style.display='none'">` : '🏟'}
              <span id="pclub-${idx}">${club}</span>
            </div>
            <div class="player-nation">
              ${p.nationality || '—'} · ${pos}
              ${p.age ? ` · Age ${p.age}` : ''}
            </div>
          </div>
        </div>
        <div style="padding:6px 12px 8px;font-size:11px;color:var(--text3);display:flex;align-items:center;gap:4px;border-top:1px solid var(--border);">
          <span>📊</span> Tap for stats &amp; profile
        </div>
      </div>`;
  }).join('');
}



/* ── Wikipedia API helper ── */
async function _fetchWikipediaData(playerName) {
  try {
    // Helper: fetch one Wikipedia page by title, returns null if not found
    const fetchPage = async (title) => {
      const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=extracts|pageimages|revisions&exintro=false&explaintext=true&rvprop=content&rvslots=main&piprop=original&format=json&origin=*`;
      const res  = await fetch(url, { signal: AbortSignal.timeout(12000) });
      const data = await res.json();
      const pObj = data?.query?.pages || {};
      const pid  = Object.keys(pObj)[0];
      if (!pid || pid === '-1') return null;
      const page     = pObj[pid];
      const wikitext = page?.revisions?.[0]?.slots?.main?.['*'] || '';
      return {
        extract   : page?.extract || '',
        wikitext,
        image     : page?.original?.source || '',
        title     : page?.title || title,
        pageTitle : page?.title || title,
        hasInfobox: /\{\{[Ii]nfobox\s+football\s+bio/i.test(wikitext)
      };
    };

    // Strategy 1: exact player name directly (most reliable for famous players)
    let best = await fetchPage(playerName);
    if (best?.hasInfobox) return best;

    // Strategy 2: search, sort results putting exact-name pages first
    const sRes  = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(playerName + ' footballer')}&format=json&origin=*&srlimit=10`, { signal: AbortSignal.timeout(8000) });
    const sData = await sRes.json();
    const ranked = [...(sData?.query?.search || [])].sort((a, b) => {
      const score = t => {
        const tl = t.toLowerCase(), nl = playerName.toLowerCase();
        if (tl === nl) return 0;
        if (tl === nl + ' (footballer)') return 1;
        if (tl.includes(nl) && !/^(career of|personal life|list of)/i.test(tl)) return 2;
        return 3;
      };
      return score(a.title) - score(b.title);
    });

    for (const pg of ranked) {
      const c = await fetchPage(pg.title);
      if (c?.hasInfobox) return c;
      if (!best && c) best = c;
    }

    // Strategy 3: try accent-stripped name and "(footballer)" suffix
    const noAccent = playerName.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const v of [noAccent, `${playerName} (footballer)`, `${noAccent} (footballer)`]) {
      if (v.toLowerCase() === playerName.toLowerCase()) continue;
      const c = await fetchPage(v);
      if (c?.hasInfobox) return c;
    }

    return best; // return best available even without infobox
  } catch(e) { console.error('Wiki fetch:', e); return null; }
}

/* ── Clean wiki markup from a field value ── */
function _cleanWikiField(raw) {
  if (!raw) return '';
  return raw
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/\{\{[Nn]o[Bb]old\s*\|\s*([^|}]+)[^}]*\}\}/g, '$1')
    .replace(/\{\{[Bb]irth[\s_][Dd]ate[\s_][Aa]nd[\s_][Aa]ge\s*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})[^}]*\}\}/gi, (_, y, m, d) => {
      const mo = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
      return `${parseInt(d)} ${mo[parseInt(m)]} ${y} (age ${new Date().getFullYear() - parseInt(y)})`;
    })
    .replace(/\{\{[Bb]irth[\s_][Dd]ate\s*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})[^}]*\}\}/gi, (_, y, m, d) => {
      const mo = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
      return `${parseInt(d)} ${mo[parseInt(m)]} ${y}`;
    })
    .replace(/\{\{[Hh]eight\s*\|[^}]*?m\s*=\s*([\d.]+)[^}]*\}\}/g, '$1 m')
    .replace(/\{\{[Cc]onvert\s*\|\s*([\d.]+)\s*\|\s*([a-z]+)[^}]*\}\}/gi, '$1 $2')
    .replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'{2,3}/g, '')
    .replace(/\[https?[^\s\]]*\s([^\]]*)\]/g, '$1')
    .replace(/\[https?[^\]\s]*\]/g, '')
    .replace(/\s+/g, ' ').trim();
}

/* ── Extract first number from a raw wikitext field ── */
function _numericField(raw) {
  if (!raw) return '';
  const c = raw
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[[^\]]*\]\]/g, '');
  const m = c.match(/(-?\d+)/);
  return m ? m[1] : '';
}

/* ── Parse infobox using brace-counting (handles all nested templates) ── */
function _parseWikiInfobox(wikitext) {
  const info = {};
  const ibStart = wikitext.search(/\{\{[Ii]nfobox\s+football\s+bio/i);
  if (ibStart === -1) return info;

  // Extract full infobox block by counting {{ }}
  let depth = 0, pos = ibStart, box = '';
  for (; pos < wikitext.length; pos++) {
    if (wikitext[pos] === '{' && wikitext[pos+1] === '{') { depth++; pos++; }
    else if (wikitext[pos] === '}' && wikitext[pos+1] === '}') {
      depth--; pos++;
      if (depth === 0) { box = wikitext.slice(ibStart, pos+1); break; }
    }
  }
  if (!box) return info;

  // Split into top-level pipe-delimited fields
  const fields = {};
  let cur = '', fd = 0;
  for (let ci = 0; ci < box.length; ci++) {
    const ch = box[ci];
    if ((ch==='{' && box[ci+1]==='{') || (ch==='[' && box[ci+1]==='[')) { fd++; cur+=ch; }
    else if ((ch==='}' && box[ci+1]==='}') || (ch===']' && box[ci+1]===']')) { fd--; cur+=ch; }
    else if (ch==='|' && fd===0) {
      const eq = cur.indexOf('=');
      if (eq > -1) { const k=cur.slice(0,eq).trim().toLowerCase(); const v=cur.slice(eq+1).trim(); if(k) fields[k]=v; }
      cur = '';
    } else cur += ch;
  }

  const gf = k => _cleanWikiField(fields[k] || '');
  const gn = k => _numericField(fields[k] || '');

  info.fullname    = gf('fullname') || gf('name');
  info.birth_date  = gf('birth_date');
  info.birth_place = gf('birth_place');
  info.height      = gf('height');
  info.position    = gf('position');
  info.currentclub = gf('currentclub');
  info.clubnumber  = gn('clubnumber') || gn('currentclubnumber');
  info.caption     = gf('caption');

  // Youth career — numbered fields first, then multi-line fallback
  const youthClubs = [];
  for (let n = 1; n <= 12; n++) {
    const yc = gf('youthclubs'+n), yy = gf('youthyears'+n);
    if (yc) youthClubs.push({ years: yy, club: yc });
  }
  if (!youthClubs.length) {
    const ycL = (fields['youthclubs']||'').split(/\n/).map(s=>_cleanWikiField(s)).filter(Boolean);
    const yyL = (fields['youthyears']||'').split(/\n/).map(s=>_cleanWikiField(s)).filter(Boolean);
    ycL.forEach((club,i) => youthClubs.push({ years: yyL[i]||'', club }));
  }
  info.youthClubs = youthClubs;

  // Senior career
  const seniorClubs = [];
  for (let n = 1; n <= 20; n++) {
    const sc=gf('clubs'+n), sy=gf('years'+n), sa=gn('caps'+n), sg=gn('goals'+n);
    if (sc) seniorClubs.push({ years:sy, club:sc, apps:sa, goals:sg });
  }
  if (!seniorClubs.length) {
    const scL=(fields['clubs']||'').split(/\n/).map(s=>_cleanWikiField(s)).filter(Boolean);
    const syL=(fields['years']||'').split(/\n/).map(s=>_cleanWikiField(s)).filter(Boolean);
    const saL=(fields['caps'] ||'').split(/\n/).map(s=>_numericField(s)).filter(Boolean);
    const sgL=(fields['goals']||'').split(/\n/).map(s=>_numericField(s)).filter(Boolean);
    scL.forEach((club,i) => seniorClubs.push({ years:syL[i]||'', club, apps:saL[i]||'', goals:sgL[i]||'' }));
  }
  info.seniorClubs = seniorClubs;

  // International career
  const intlCareer = [];
  for (let n = 1; n <= 10; n++) {
    const tc=gf('nationalteam'+n)||(n===1?gf('nationalteam'):'');
    const ty=gf('nationalyears'+n)||(n===1?gf('nationalyears'):'');
    const ta=gn('nationalcaps'+n) ||(n===1?gn('nationalcaps') :'');
    const tg=gn('nationalgoals'+n)||(n===1?gn('nationalgoals'):'');
    if (tc) intlCareer.push({ years:ty, team:tc, apps:ta, goals:tg });
  }
  info.intlCareer = intlCareer;
  return info;
}

/* ── Parse plain-text extract into intro + sections ── */
function _parseExtractSections(extract) {
  if (!extract) return { intro:'', sections:[] };
  const sections = [];
  let heading='__intro__', level=0, buf=[];
  for (const line of extract.split('\n')) {
    const h2=line.match(/^==\s*(.+?)\s*==\s*$/), h3=line.match(/^===\s*(.+?)\s*===\s*$/);
    if (h2||h3) {
      if (buf.some(l=>l.trim())) sections.push({ heading, level, lines:buf });
      heading=(h2||h3)[1]; level=h3?3:2; buf=[];
    } else buf.push(line);
  }
  if (buf.some(l=>l.trim())) sections.push({ heading, level, lines:buf });
  const introSec = sections.find(s=>s.heading==='__intro__');
  return { intro: introSec?introSec.lines.join('\n'):'', sections: sections.filter(s=>s.heading!=='__intro__') };
}

/* ── Open full player profile overlay (Wikipedia-style) ── */
async function openPlayerProfile(playerId, fbName) {
  let overlay = document.getElementById('player-profile-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'player-profile-overlay';
    overlay.className = 'gp-white';
    overlay.style.cssText = `position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;font-family:'DM Sans',sans-serif;animation:fadeIn .25s ease;`;
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div class="gp-header">
      <button class="gp-back-btn" onclick="closePlayerProfile()">&#8249;</button>
      <span class="gp-header-title">Player Profile</span>
    </div>
    <div class="gp-body" style="display:flex;align-items:center;justify-content:center;">
      <div style="text-align:center;">
        <div style="width:44px;height:44px;border-radius:50%;border:3px solid #e5e7eb;border-top-color:#1a73e8;animation:spin .9s linear infinite;margin:0 auto 12px;"></div>
        <div style="color:#5f6368;font-size:13px;">Loading player profile&#8230;</div>
      </div>
    </div>`;
  overlay.style.display = 'flex';

  // Highlightly (real integration — api/football.js) — real season stats
  if (!_playerDetailCache[playerId]) {
    try {
      let result = null;
      if (playerId && playerId !== 0) {
        const profRes = await fetch(`/api/football?endpoint=players&id=${playerId}`, { headers: await window._psAuthHeaders(), signal: AbortSignal.timeout(8000) });
        const statsRes = await fetch(`/api/football?endpoint=player-stats&id=${playerId}`, { headers: await window._psAuthHeaders(), signal: AbortSignal.timeout(8000) });
        const prof = profRes.ok ? await profRes.json() : { response: [] };
        const statsData = statsRes.ok ? await statsRes.json() : { response: [] };
        const p = (prof.response || [])[0]?.player || {};
        const seasons = statsData.response || [];
        const latest = seasons[0] || {};
        result = {
          player: p,
          statistics: [{
            team:  { id: latest?.team?.id || null, name: latest?.team?.name || '—', logo: latest?.team?.logo || '' },
            games: { position: p.position || '—', appearences: latest?.appearances ?? latest?.apps ?? null, rating: latest?.rating ?? null },
            goals: { total: latest?.goals ?? null, assists: latest?.assists ?? null },
          }],
        };
      }
      _playerDetailCache[playerId] = result;
    } catch(e) { console.warn('[Players] profile fetch failed:', e); _playerDetailCache[playerId] = null; }
  }

  const entry      = _playerDetailCache[playerId];
  const p          = entry?.player || {};
  const stats      = entry?.statistics || [];
  const main       = stats[0] || {};
  const playerName = fbName || (`${p.firstname||''} ${p.lastname||''}`).trim() || 'Unknown';

  const [wikiData, recentMatchData] = await Promise.all([
    _fetchWikipediaData(playerName),
    main.team?.id ? fetch(`/api/football?endpoint=recent-match&teamId=${main.team.id}&playerId=${playerId}`, { headers: await window._psAuthHeaders(), signal: AbortSignal.timeout(8000) })
        .then(r => r.ok ? r.json() : { response: null }).catch(() => ({ response: null }))
      : Promise.resolve({ response: null }),
  ]);
  const recentMatch = recentMatchData?.response || null;
  const infobox  = wikiData ? _parseWikiInfobox(wikiData.wikitext) : {};
  const { intro, sections } = _parseExtractSections(wikiData?.extract || '');

  const photo       = p.photo || wikiData?.image || '';
  const displayName = wikiData?.title || playerName;

  function renderText(text) {
    return text.split('\n\n').map(t=>t.trim()).filter(t=>t.length>30)
      .map(t=>`<p style="font-size:14px;color:var(--text2);line-height:1.75;margin:0 0 12px;">${t.replace(/\n/g,' ')}</p>`)
      .join('');
  }

  const sectionsHtml = sections.map(sec => {
    const body = renderText(sec.lines.join('\n'));
    if (!body) return '';
    const tag = sec.level===3?'h3':'h2';
    const st  = sec.level===3
      ? 'font-size:15px;font-weight:700;color:var(--text);margin:16px 0 8px;'
      : 'font-size:18px;font-weight:700;color:var(--text);margin:24px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--border);';
    return `<${tag} style="${st}">${sec.heading}</${tag}>${body}`;
  }).join('');

  const personalRows = [
    infobox.fullname                                     ? ['Full name',      infobox.fullname]                                   : null,
    infobox.birth_date                                   ? ['Date of birth',  infobox.birth_date]                                 : null,
    infobox.birth_place                                  ? ['Place of birth', infobox.birth_place]                                : null,
    (p.height||infobox.height)                           ? ['Height',         p.height||infobox.height]                           : null,
    (infobox.position||p.position||main.games?.position) ? ['Position',       infobox.position||p.position||main.games?.position] : null,
  ].filter(Boolean);

  const teamRows = [
    (infobox.currentclub||main.team?.name)   ?['Current team',infobox.currentclub||main.team?.name]  :null,
    (infobox.clubnumber||main.games?.number) ?['Number',      infobox.clubnumber||main.games?.number] :null,
  ].filter(Boolean);

  const sHdr = t=>`<div style="background:rgba(100,130,200,0.15);padding:8px 12px;border-bottom:1px solid var(--border);"><span style="font-size:13px;font-weight:700;color:var(--text);">${t}</span></div>`;
  const iTr  = (l,v,b)=>`<tr style="border-bottom:1px solid var(--border);"><td style="padding:9px 12px;font-size:13px;font-weight:700;color:var(--text);width:42%;vertical-align:top;">${l}</td><td style="padding:9px 12px;font-size:13px;color:${b?'#6ba3e0':'var(--text2)'};vertical-align:top;">${v}</td></tr>`;
  const cTh  = `<tr style="background:var(--bg3);border-bottom:1px solid var(--border);"><th style="padding:7px 12px;font-size:11px;font-weight:700;color:var(--text3);text-align:left;">Years</th><th style="padding:7px 12px;font-size:11px;font-weight:700;color:var(--text3);text-align:left;">Team</th><th style="padding:7px 12px;font-size:11px;font-weight:700;color:var(--text3);text-align:center;">Apps</th><th style="padding:7px 12px;font-size:11px;font-weight:700;color:var(--text3);text-align:center;">(Gls)</th></tr>`;

  const yR = (infobox.youthClubs ||[]).map(c=>`<tr style="border-bottom:1px solid var(--border);"><td style="padding:8px 12px;font-size:13px;color:var(--text2);">${c.years}</td><td style="padding:8px 12px;font-size:13px;color:#6ba3e0;font-weight:500;" colspan="2">${c.club}</td></tr>`).join('');
  const sR = (infobox.seniorClubs||[]).map(c=>`<tr style="border-bottom:1px solid var(--border);"><td style="padding:8px 12px;font-size:13px;color:var(--text2);">${c.years}</td><td style="padding:8px 12px;font-size:13px;color:#6ba3e0;font-weight:500;">${c.club}</td><td style="padding:8px 12px;font-size:13px;color:var(--text);text-align:center;">${c.apps||'&#8212;'}</td><td style="padding:8px 12px;font-size:13px;color:var(--text);text-align:center;">(${c.goals||'&#8212;'})</td></tr>`).join('');
  const iR = (infobox.intlCareer ||[]).map(c=>`<tr style="border-bottom:1px solid var(--border);"><td style="padding:8px 12px;font-size:13px;color:var(--text2);">${c.years}</td><td style="padding:8px 12px;font-size:13px;color:#6ba3e0;font-weight:500;">${c.team}</td><td style="padding:8px 12px;font-size:13px;color:var(--text);text-align:center;">${c.apps||'&#8212;'}</td><td style="padding:8px 12px;font-size:13px;color:var(--text);text-align:center;">(${c.goals||'&#8212;'})</td></tr>`).join('');

  overlay.innerHTML = `
    <div class="gp-header">
      <button class="gp-back-btn" onclick="closePlayerProfile()">&#8249;</button>
      <span class="gp-header-title">${displayName}</span>
    </div>
    <div class="gp-body">

      <div class="gp-card">
        <div class="gp-name-row">
          ${photo
            ? `<img class="gp-photo" src="${photo}" onerror="this.outerHTML='<div class=&quot;gp-photo-fallback&quot;>&#9917;</div>'">`
            : `<div class="gp-photo-fallback">&#9917;</div>`}
          <div>
            <div class="gp-name">${displayName}</div>
            <div class="gp-subtitle">${[p.nationality, main.games?.position || p.position].filter(Boolean).join(' &middot; ')}</div>
            ${main.team?.name ? `<div class="gp-subtitle">${main.team.name}</div>` : ''}
          </div>
        </div>
      </div>

      ${recentMatch ? `
      <div class="gp-card">
        <div class="gp-section-title">Recent match</div>
        <div class="gp-match-meta">${recentMatch.status}${recentMatch.date ? ' &middot; ' + new Date(recentMatch.date).toLocaleDateString() : ''}</div>
        <div class="gp-recent-match-row">
          <div class="gp-team-col">
            ${recentMatch.home.logo ? `<img class="gp-team-badge" src="${recentMatch.home.logo}" onerror="this.style.display='none'">` : `<div class="gp-team-badge"></div>`}
            <div class="gp-team-name">${recentMatch.home.name}</div>
          </div>
          <div class="gp-score">${recentMatch.score}</div>
          <div class="gp-team-col">
            ${recentMatch.away.logo ? `<img class="gp-team-badge" src="${recentMatch.away.logo}" onerror="this.style.display='none'">` : `<div class="gp-team-badge"></div>`}
            <div class="gp-team-name">${recentMatch.away.name}</div>
          </div>
        </div>
        ${recentMatch.playerLine ? `
        <div class="gp-player-line">
          ${displayName} stats: ${(recentMatch.playerLine.minutesPlayed ?? recentMatch.playerLine.minutes) ?? '—'} mins,
          ${(recentMatch.playerLine.shots ?? recentMatch.playerLine.totalShots) ?? 0} shots,
          ${recentMatch.playerLine.goals ?? 0} goals,
          ${recentMatch.playerLine.assists ?? 0} assists
        </div>` : `<div class="gp-player-line">Detailed player stats for this match aren't available yet</div>`}
      </div>` : ''}

      <div class="gp-card">
        <div class="gp-section-title">Overview</div>
        <div class="gp-overview-text">
          ${intro ? intro.split('\n\n')[0] : `${displayName} is a professional footballer.`}
          ${wikiData?.pageTitle ? ` <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(wikiData.pageTitle)}" target="_blank" style="color:#1a73e8;text-decoration:none;">Wikipedia &rsaquo;</a>` : ''}
        </div>
      </div>

      ${main.games?.appearences != null || main.goals?.total != null ? `
      <div class="gp-card">
        <div class="gp-section-title">Stats &middot; ${main.team?.name || 'Current club'}</div>
        <div class="gp-stat-grid">
          <div><div class="gp-stat-num">${main.games?.appearences ?? '—'}</div><div class="gp-stat-label">MATCHES</div></div>
          <div><div class="gp-stat-num">${main.goals?.total ?? '—'}</div><div class="gp-stat-label">GOALS</div></div>
          <div><div class="gp-stat-num">${main.goals?.assists ?? '—'}</div><div class="gp-stat-label">ASSISTS</div></div>
          <div><div class="gp-stat-num">${main.games?.rating ?? '—'}</div><div class="gp-stat-label">RATING</div></div>
        </div>
        <div class="gp-source-tag">Source: Highlightly &middot; current season</div>
      </div>` : ''}

      <div class="gp-card" style="padding:0;overflow:hidden;">
        ${personalRows.length?sHdr('Personal information')+`<table style="width:100%;border-collapse:collapse;">${personalRows.map(([l,v])=>iTr(l,v,false)).join('')}</table>`:''}
        ${teamRows.length    ?sHdr('Team information')    +`<table style="width:100%;border-collapse:collapse;">${teamRows.map(([l,v])=>iTr(l,v,true)).join('')}</table>`:''}
        ${yR?sHdr('Youth career')              +`<table style="width:100%;border-collapse:collapse;">${yR}</table>`:''}
        ${sR?sHdr('Senior career*')            +`<table style="width:100%;border-collapse:collapse;">${cTh}${sR}</table>`:''}
        ${iR?sHdr('International career&#8225;')+`<table style="width:100%;border-collapse:collapse;">${cTh}${iR}</table>`:''}
        ${!personalRows.length&&!yR&&!sR?`<div style="padding:16px;text-align:center;color:#9aa0a6;font-size:13px;">Detailed infobox not available for this player on Wikipedia.</div>`:''}
        <div style="padding:8px 12px;font-size:11px;color:#9aa0a6;border-top:1px solid #f1f3f4;text-align:center;">Source: Wikipedia, the free encyclopedia</div>
      </div>

      ${sectionsHtml?`<div class="gp-card">${sectionsHtml}</div>`:''}

      <div style="height:24px;"></div>
    </div>`;
}

function closePlayerProfile() {
  const overlay = document.getElementById('player-profile-overlay');
  if (overlay) overlay.style.display = 'none';
}

window.openPlayerProfile  = openPlayerProfile;
window.closePlayerProfile = closePlayerProfile;



/* ═══════════════════════════════════════════
   433-STYLE FLASHY HOME FEED
   Sharp cards, live badges, trending pulse
═══════════════════════════════════════════ */

// Inject 433-style CSS dynamically
(function inject433Styles() {
  const s = document.createElement('style');
  s.textContent = `
  /* ── 433 Sharp Card System ── */
  .ps-card {
    background:#fff;
    border-radius:16px;
    overflow:hidden;
    box-shadow:0 2px 12px rgba(0,0,0,0.08);
    margin-bottom:14px;
    cursor:pointer;
    transition:transform .15s,box-shadow .15s;
    border:none;
    position:relative;
  }
  .ps-card:active { transform:scale(0.97); box-shadow:0 1px 6px rgba(0,0,0,0.06); }

  /* Colour-coded left accent stripe */
  .ps-card::before {
    content:'';
    position:absolute;
    left:0; top:0; bottom:0;
    width:4px;
    background:linear-gradient(180deg,#10b981,#059669);
  }
  .ps-card.trending::before { background:linear-gradient(180deg,#f43f5e,#ef4444); }
  .ps-card.ucl::before      { background:linear-gradient(180deg,#3b82f6,#1d4ed8); }
  .ps-card.npfl::before     { background:linear-gradient(180deg,#16a34a,#14532d); }

  .ps-card-img {
    width:100%;
    height:180px;
    object-fit:cover;
    display:flex;
    align-items:center;
    justify-content:center;
    font-size:72px;
    background:linear-gradient(135deg,#0f172a,#1e293b);
  }

  .ps-card-body { padding:12px 14px 14px; }
  .ps-card-meta {
    display:flex; align-items:center; gap:8px; margin-bottom:7px;
  }
  .ps-card-cat {
    font-size:10px; font-weight:800; letter-spacing:.06em;
    text-transform:uppercase; color:#10b981;
    background:rgba(16,185,129,0.1);
    padding:2px 8px; border-radius:20px;
  }
  .ps-card-cat.trending { color:#f43f5e; background:rgba(244,63,94,0.1); }
  .ps-card-cat.ucl      { color:#3b82f6; background:rgba(59,130,246,0.1); }
  .ps-card-time { font-size:11px; color:#94a3b8; margin-left:auto; }

  .ps-card-title {
    font-size:15px; font-weight:700; color:#0f172a; line-height:1.4;
    margin-bottom:10px; letter-spacing:-.01em;
  }

  .ps-card-footer {
    display:flex; align-items:center; gap:12px;
  }
  .ps-card-stat {
    display:flex; align-items:center; gap:4px;
    font-size:12px; font-weight:600; color:#64748b;
  }

  /* ── LIVE badge ── */
  .live-badge {
    display:inline-flex; align-items:center; gap:4px;
    background:#f43f5e; color:#fff;
    font-size:10px; font-weight:800; letter-spacing:.06em;
    padding:2px 8px; border-radius:20px;
    animation:livePulse 1.5s ease-in-out infinite;
  }
  @keyframes livePulse {
    0%,100%{ box-shadow:0 0 0 0 rgba(244,63,94,0.5); }
    50%    { box-shadow:0 0 0 6px rgba(244,63,94,0); }
  }
  .live-dot-sm {
    width:5px; height:5px; border-radius:50%;
    background:#fff; animation:blink 1s infinite;
  }

  /* ── TRENDING badge ── */
  .trending-badge {
    display:inline-flex; align-items:center; gap:4px;
    background:linear-gradient(90deg,#ff6b35,#f43f5e);
    color:#fff; font-size:10px; font-weight:800;
    padding:2px 8px; border-radius:20px;
  }

  /* ── Fan Streak Banner ── */
  .streak-banner {
    background:linear-gradient(135deg,#1a0a2e,#0d0d1a);
    border:1px solid rgba(251,191,36,0.3);
    border-radius:14px; padding:12px 16px;
    margin:0 14px 14px;
    display:flex; align-items:center; gap:12px;
    cursor:pointer; flex-shrink:0;
  }
  .streak-fire { font-size:28px; animation:fireShake .5s ease infinite alternate; }
  @keyframes fireShake {
    from { transform:rotate(-5deg) scale(1); }
    to   { transform:rotate(5deg) scale(1.08); }
  }
  .streak-info { flex:1; }
  .streak-count { font-family:'Bebas Neue',sans-serif; font-size:24px; color:#fbbf24; letter-spacing:.04em; line-height:1; }
  .streak-label { font-size:11px; color:rgba(255,255,255,0.6); margin-top:1px; }
  .streak-bar-wrap { width:60px; }
  .streak-bar-bg { height:4px; background:rgba(255,255,255,0.1); border-radius:4px; overflow:hidden; }
  .streak-bar-fill { height:100%; background:linear-gradient(90deg,#fbbf24,#f59e0b); border-radius:4px; transition:width .5s; }

  /* ── Interest pill tabs ── */
  .for-you-tabs {
    display:flex; gap:0; padding:0 14px;
    border-bottom:2px solid var(--border); margin-bottom:12px;
    overflow-x:auto; scrollbar-width:none; flex-shrink:0;
  }
  .for-you-tabs::-webkit-scrollbar { display:none; }
  .fyt { flex-shrink:0; padding:10px 16px; font-size:13px; font-weight:700;
    color:var(--text3); cursor:pointer; border-bottom:2px solid transparent;
    margin-bottom:-2px; transition:color .2s,border-color .2s; white-space:nowrap; }
  .fyt.on { color:#10b981; border-bottom-color:#10b981; }

  /* ── War Room Chat (WhatsApp-inspired: bigger, flatter, no glass/shine) ── */
  #war-room-overlay {
    position:fixed; inset:0; z-index:1400;
    background:#0b0f17; display:none; flex-direction:column;
    font-family:'DM Sans',sans-serif;
  }
  #war-room-overlay.active { display:flex; }
  .wr-hdr {
    background:#0f1a13;
    padding:14px 16px; display:flex; align-items:center; gap:14px;
    border-bottom:1px solid rgba(255,255,255,0.08); flex-shrink:0;
  }
  .wr-title { font-family:'Bebas Neue',sans-serif; font-size:24px; color:#fff; letter-spacing:.04em; flex:1; }
  .wr-close { background:rgba(255,255,255,0.1); border:none; color:#fff;
    width:42px; height:42px; border-radius:50%;
    display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0; }
  .wr-live-tag { background:#e11d48; color:#fff; font-size:11px; font-weight:800;
    padding:4px 10px; border-radius:20px; letter-spacing:.05em; }
  .wr-online-bar {
    padding:9px 16px; background:#10261a;
    border-bottom:1px solid rgba(255,255,255,0.06);
    font-size:12.5px; color:#34d399; display:flex; align-items:center; gap:8px; flex-shrink:0; font-weight:600;
  }
  .wr-body { flex:1; overflow-y:auto; padding:16px; background:#0b0f17;
    display:flex; flex-direction:column; gap:14px; -webkit-overflow-scrolling:touch; }
  .wr-msg { display:flex; gap:12px; align-items:flex-end; }
  .wr-msg.mine { flex-direction:row-reverse; }
  .wr-avatar {
    width:40px; height:40px; border-radius:50%; flex-shrink:0;
    background:#059669;
    display:flex; align-items:center; justify-content:center;
    font-size:14px; font-weight:700; color:#fff;
  }
  .wr-bubble-col { max-width:78%; }
  .wr-bubble {
    padding:11px 14px; border-radius:16px;
    font-size:15.5px; line-height:1.5; color:#fff;
    background:#1c2430; word-break:break-word;
    cursor:pointer;
  }
  .wr-msg.mine .wr-bubble { background:#0d5c43; border-radius:16px 16px 4px 16px; }
  .wr-msg:not(.mine) .wr-bubble { border-radius:16px 16px 16px 4px; }
  .wr-bubble-name { font-size:12.5px; font-weight:700; color:#34d399; margin-bottom:4px; }
  .wr-time { font-size:11.5px; color:rgba(255,255,255,0.35); margin-top:4px; padding:0 4px; }
  .wr-msg.mine .wr-time { text-align:right; }

  /* Reply quote shown inside a bubble */
  .wr-reply-quote {
    border-left:3px solid #34d399; background:rgba(255,255,255,0.06);
    border-radius:8px; padding:6px 10px; margin-bottom:6px; font-size:13px;
  }
  .wr-reply-quote-name { color:#34d399; font-weight:700; font-size:12px; }
  .wr-reply-quote-text { color:rgba(255,255,255,0.6); margin-top:1px;
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

  /* Reply preview bar above the input, before sending */
  .wr-reply-bar {
    display:none; align-items:center; gap:10px; padding:10px 16px;
    background:#141b26; border-top:1px solid rgba(255,255,255,0.08); flex-shrink:0;
  }
  .wr-reply-bar.active { display:flex; }
  .wr-reply-bar-line { flex:1; border-left:3px solid #34d399; padding-left:10px; min-width:0; }
  .wr-reply-bar-name { color:#34d399; font-weight:700; font-size:12.5px; }
  .wr-reply-bar-text { color:rgba(255,255,255,0.55); font-size:13px;
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .wr-reply-bar-cancel { background:none; border:none; color:rgba(255,255,255,0.5);
    font-size:20px; cursor:pointer; padding:4px 8px; flex-shrink:0; }

  /* Media inside bubbles */
  .wr-media-img { max-width:100%; border-radius:12px; display:block; margin-bottom:6px; }
  .wr-media-video { max-width:100%; border-radius:12px; display:block; margin-bottom:6px; background:#000; }
  .wr-voice-row { display:flex; align-items:center; gap:10px; min-width:180px; }
  .wr-voice-row audio { height:36px; max-width:200px; }
  .wr-sticker-bubble { background:none !important; padding:0 !important; font-size:52px; line-height:1; }

  /* Message action sheet (Reply / Forward) */
  .wr-action-sheet-backdrop {
    position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1500; display:none;
  }
  .wr-action-sheet-backdrop.active { display:block; }
  .wr-action-sheet {
    position:fixed; left:0; right:0; bottom:0; z-index:1501;
    background:#141b26; border-radius:18px 18px 0 0; padding:8px 0 max(8px,env(safe-area-inset-bottom));
  }
  .wr-action-item {
    display:flex; align-items:center; gap:14px; padding:16px 20px;
    color:#fff; font-size:16px; font-weight:600; cursor:pointer;
  }
  .wr-action-item:active { background:rgba(255,255,255,0.06); }

  /* Report/Block sheet (reusable — profile, comment, or video) */
  .mod-sheet-backdrop {
    position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1600; display:none;
  }
  .mod-sheet-backdrop.open { display:block; }
  .mod-sheet {
    position:fixed; left:0; right:0; bottom:-100%; z-index:1601;
    background:#141b26; border-radius:18px 18px 0 0; padding:8px 0 max(8px,env(safe-area-inset-bottom));
    transition: bottom .25s ease;
  }
  .mod-sheet.open { bottom:0; }
  .mod-sheet-row {
    display:flex; align-items:center; padding:16px 20px;
    color:#fff; font-size:15.5px; font-weight:600; cursor:pointer;
  }
  .mod-sheet-row:active { background:rgba(255,255,255,0.06); }
  .mod-sheet-row.danger { color:#f87171; }

  /* Sticker picker */
  .wr-sticker-picker {
    display:none; background:#141b26; border-top:1px solid rgba(255,255,255,0.08);
    padding:12px 12px 4px; flex-shrink:0;
  }
  .wr-sticker-picker.active { display:block; }
  .wr-sticker-tabs { display:flex; gap:8px; margin-bottom:10px; }
  .wr-sticker-tab { padding:6px 12px; border-radius:14px; font-size:12.5px; font-weight:700;
    color:rgba(255,255,255,0.5); background:rgba(255,255,255,0.06); cursor:pointer; }
  .wr-sticker-tab.on { color:#0b0f17; background:#34d399; }
  .wr-sticker-grid { display:grid; grid-template-columns:repeat(6,1fr); gap:4px;
    max-height:180px; overflow-y:auto; padding-bottom:10px; }
  .wr-sticker-grid span { font-size:28px; text-align:center; padding:6px 0; cursor:pointer; border-radius:10px; }
  .wr-sticker-grid span:active { background:rgba(255,255,255,0.08); }

  /* Input bar */
  .wr-input-bar {
    display:flex; gap:8px; align-items:center; padding:12px 14px max(12px,env(safe-area-inset-bottom));
    border-top:1px solid rgba(255,255,255,0.08); flex-shrink:0;
    background:#0b0f17;
  }
  .wr-icon-btn {
    width:44px; height:44px; border-radius:50%; flex-shrink:0; border:none; cursor:pointer;
    background:rgba(255,255,255,0.08); color:#fff;
    display:flex; align-items:center; justify-content:center;
  }
  .wr-icon-btn.recording { background:#e11d48; }
  .wr-input {
    flex:1; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.12);
    border-radius:24px; padding:12px 18px; font-size:16px; color:#fff;
    font-family:'DM Sans',sans-serif; outline:none;
  }
  .wr-input::placeholder { color:rgba(255,255,255,0.35); }
  .wr-send-btn {
    width:44px; height:44px; border-radius:50%; flex-shrink:0;
    background:#059669; border:none; cursor:pointer;
    display:flex; align-items:center; justify-content:center;
  }
  .wr-upload-status { font-size:12.5px; color:#34d399; padding:0 16px 8px; flex-shrink:0; }
  .wr-recording-timer { font-size:14px; color:#f43f5e; font-weight:700; padding:0 8px; flex-shrink:0; }

  /* ── Infinite scroll sentinel ── */
  .scroll-sentinel { height:1px; pointer-events:none; }
  .load-more-spinner {
    display:flex; align-items:center; justify-content:center; gap:10px;
    padding:16px; color:var(--text3); font-size:13px;
  }

  /* ── 433 Home header ── */
  .ps-home-hdr {
    background:linear-gradient(135deg,#0a0f1e 0%,#0d1f16 100%);
    padding:16px 16px 0; flex-shrink:0;
  }
  .ps-home-logo {
    font-family:'Bebas Neue',sans-serif; font-size:30px; letter-spacing:.06em;
    color:#fff; display:flex; align-items:center; gap:10px;
  }
  .ps-home-logo span { color:#10b981; }
  .ps-home-sub { font-size:11px; color:rgba(255,255,255,0.5); margin-top:1px; padding-bottom:14px; }
  `;
  document.head.appendChild(s);
})();

// Firestore helpers now available via window._psFs (set by the module script above)
// RTDB is not used in this block — removed broken imports

/* ═══════════════════════════════════════════
   FAN STREAK SYSTEM
═══════════════════════════════════════════ */
let fanStreak = 0;
let lastCheckIn = '';

// Fix keyboard covering AI input on mobile
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    const aiPage = document.getElementById('page-ai');
    if (!aiPage || aiPage.style.display === 'none') return;
    const keyboardHeight = window.innerHeight - window.visualViewport.height;
    const inputBar = aiPage.querySelector('.ai-input-bar');
    if (inputBar) {
      inputBar.style.paddingBottom = keyboardHeight > 50
        ? (keyboardHeight + 8) + 'px'
        : '14px';
      // Scroll to bottom of chat
      const messages = document.getElementById('ai-chat-body');
      if (messages) messages.scrollTop = messages.scrollHeight;
    }
  });
}

// ── Per-user lifecycle ───────────────────────────────────────────────
// Called by firebase-auth.js on EVERY auth change (login, logout, account
// switch). Wipes everything that belongs to the previous account, then loads
// the new account's data fresh from Firestore. (Previously this ran once, so
// a login after the first page load never loaded the saved profile, and a
// second account inherited the first one's in-memory data.)
let _psLastUid = null;
function _psResetUserState() {
  try { cleanupFirebaseListeners(); } catch (e) {}
  try { _subscribedVideoMetrics.clear(); } catch (e) {}
  profileData = { name: '', email: '', initials: '', avatarUrl: null, handle: null, bio: '', links: [], pinnedPostIds: [] };
  selectedTeams.clear(); selectedLeagues.clear();
  fanStreak = 0; lastCheckIn = '';
  _psMyPostCount = null;
  try { savedHighlights.clear(); _hl.likes = new Set(); _hl.loading = null; _hl.uid = null; } catch (e) {}
  try {
    appState.notifications = []; appState.settings = null; appState.userCollections = null;
    appState.following = []; appState.followers = []; appState.blockedUsers = [];
    appState.videoMetrics = {}; appState.userProfile = null;
  } catch (e) {}
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('profile-name', ''); set('profile-username', ''); set('profile-initials', '');
  const img = document.getElementById('profile-avatar-img');
  if (img) { img.removeAttribute('src'); img.style.display = 'none'; }
  const ini = document.getElementById('profile-initials');
  if (ini) ini.style.display = '';
  try { renderSelectionList('team-list', ALL_TEAMS, selectedTeams); renderSelectionList('league-list', ALL_LEAGUES, selectedLeagues); } catch (e) {}
  try { updateProfileStats(); } catch (e) {}
}
window.psHandleAuthChange = function (user) {
  const uid = user ? user.uid : null;
  if (uid && uid === _psLastUid) return;      // same user, nothing to do
  _psResetUserState();
  _psLastUid = uid;
  if (uid) {
    fetchUserStreak(uid);
    _psRefreshMyVideoCount();
    try { _hlLoadUser(); } catch (e) {}
  } else {
    renderStreakBanner();
  }
};
// If the auth event somehow fired before this script finished parsing, catch up.
document.addEventListener('DOMContentLoaded', () => {
  if (window._psCurrentUser !== undefined && _psLastUid === null && window._psCurrentUser) window.psHandleAuthChange(window._psCurrentUser);
});

async function fetchUserStreak(uid) {
  try {
    const { doc, getDoc, setDoc, db } = window._psFs || {};
    if (!doc || !db) { checkFanStreak(); return; }
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      fanStreak   = data.streakCount || 0;
      lastCheckIn = data.lastLogin ? new Date(data.lastLogin.toDate()).toDateString() : '';
      _applyStoredProfileData(data);
      if (!data.handle) _psRecoverHandle(uid);
    } else {
      const u = window._psCurrentUser;
      await setDoc(userDocRef, {
        streakCount: 0, lastLogin: null,
        createdAt: new Date(),
      }, { merge: true });
    }
  } catch(e) { console.warn('[Streak] fetchUserStreak:', e); }
  checkFanStreak();
}

// Applies whatever profile fields exist in the user's Firestore doc onto
// profileData + the visible UI — avatar, name, email — so a real returning
// user sees their own info instead of the hardcoded "John Doe" placeholder.
function _psHealOwnName() {
  const u = window._psCurrentUser;
  const n = String(profileData.name || '').trim();
  if (!n) return;
  const local = (u && u.email) ? u.email.split('@')[0].toLowerCase() : '';
  if (!(n.includes('@') || (local && n.toLowerCase() === local))) return;
  const fixed = profileData.handle ? (profileData.handle.charAt(0).toUpperCase() + profileData.handle.slice(1)) : 'Fan';
  profileData.name = fixed;
  const { doc, setDoc, db } = window._psFs || {};
  if (u && db) setDoc(doc(db, 'users', u.uid), { name: fixed }, { merge: true }).catch(() => {});
}
function _applyStoredProfileData(data) {
  if (!data) return;
  if (data.avatarUrl) profileData.avatarUrl = data.avatarUrl;
  // 'name' is the current field; 'username' is what older saves used for
  // display name before the real @handle field existed — support both.
  if (data.name)      profileData.name = data.name;
  else if (data.username) profileData.name = data.username;
  if (data.handle)    profileData.handle = data.handle;
  if (typeof data.bio === 'string') profileData.bio = data.bio;
  if (Array.isArray(data.links)) profileData.links = data.links;
  if (Array.isArray(data.pinnedPostIds)) profileData.pinnedPostIds = data.pinnedPostIds;
  if (data.createdAt) profileData.createdAt = data.createdAt;

  // Restore Team/League picks and re-render the pickers + stats so the
  // Dashboard reflects what was actually saved, not the hardcoded defaults.
  if (Array.isArray(data.myTeams) || Array.isArray(data.myLeagues)) {
    if (Array.isArray(data.myTeams)) {
      selectedTeams.clear();
      data.myTeams.forEach(t => selectedTeams.add(t));
    }
    if (Array.isArray(data.myLeagues)) {
      selectedLeagues.clear();
      data.myLeagues.forEach(l => selectedLeagues.add(l));
    }
    try { renderSelectionList('team-list', ALL_TEAMS, selectedTeams); } catch (e) {}
    try { renderSelectionList('league-list', ALL_LEAGUES, selectedLeagues); } catch (e) {}
    try { updateProfileStats(); } catch (e) {}
  }
  _psHealOwnName();
  if (profileData.name) {
    profileData.initials = _psInitials(profileData.name);
  }

  const img = document.getElementById('profile-avatar-img');
  const initials = document.getElementById('profile-initials');
  const nameEl = document.getElementById('profile-name');
  const emailEl = document.getElementById('profile-email');
  const usernameEl = document.getElementById('profile-username');

  if (profileData.avatarUrl && img && initials) {
    img.src = profileData.avatarUrl;
    img.style.display = 'block';
    initials.style.display = 'none';
  } else if (initials) {
    initials.textContent = profileData.initials;
  }
  if (nameEl) nameEl.textContent = profileData.name;
  if (emailEl) emailEl.textContent = profileData.email;
  if (usernameEl) usernameEl.textContent = profileData.handle ? '@' + profileData.handle : '';
}


async function checkFanStreak() {
  const today = new Date().toDateString();
  const isMatchDay = true;
  if (lastCheckIn === today) { renderStreakBanner(); return; }
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (isMatchDay) {
    fanStreak = (lastCheckIn === yesterday) ? fanStreak + 1 : 1;
  }
  lastCheckIn = today;
  const _u = window._psCurrentUser;
  if (_u) {
    try {
      const { doc, updateDoc, serverTimestamp, db } = window._psFs || {};
      if (doc && db) await updateDoc(doc(db, 'users', _u.uid), { streakCount: fanStreak, lastLogin: serverTimestamp() });
    } catch(e) { console.warn('[Streak] updateDoc:', e); }
  }
  renderStreakBanner();
  if (fanStreak >= 3) setTimeout(() => showToast('🔥 ' + fanStreak + '-day streak! Keep it up!'), 1000);
}

function renderStreakBanner() {
  const grid = document.getElementById('home-grid');
  if (!grid) return;
  const existing = document.getElementById('streak-banner');
  if (existing) existing.remove();
  const pct = Math.min(100, (fanStreak / 7) * 100);
  const banner = document.createElement('div');
  banner.id = 'streak-banner';
  banner.className = 'streak-banner';
  banner.onclick = () => showToast(`🔥 ${fanStreak}-day streak! Log in daily to keep it!`);
  banner.innerHTML = `
    <div class="streak-fire">🔥</div>
    <div class="streak-info">
      <div class="streak-count">${fanStreak} DAY STREAK</div>
      <div class="streak-label">Log in daily during match days to keep it</div>
    </div>
    <div class="streak-bar-wrap">
      <div style="font-size:9px;color:rgba(255,255,255,0.4);margin-bottom:3px;text-align:right;">${fanStreak}/7</div>
      <div class="streak-bar-bg"><div class="streak-bar-fill" style="width:${pct}%"></div></div>
    </div>`;
  // Insert before home-grid's parent content
  const content = grid.closest('.content') || grid.parentElement;
  if (content) content.insertBefore(banner, content.firstChild);
}

/* ═══════════════════════════════════════════
   433-STYLE HOME FEED WITH INTEREST ALGORITHM
═══════════════════════════════════════════ */
let currentFeedTab = 'foryou';
let feedPage = 0;
const FEED_PAGE_SIZE = 6;
let isFeedLoading = false;
let feedObserver = null;

/* switchHomeFeedTab — called by the new header tab buttons */
function switchHomeFeedTab(el, tab) {
  currentFeedTab = tab;
  // Style the clicked tab active
  const tabBar = document.getElementById('home-feed-tabs');
  if (tabBar) {
    tabBar.querySelectorAll('div').forEach(t => {
      t.style.color = 'rgba(255,255,255,0.45)';
      t.style.borderBottomColor = 'transparent';
    });
    el.style.color = '#10b981';
    el.style.borderBottomColor = '#10b981';
  }
  feedPage = 0;
  renderFeedPage(true);
}

/* Also wire legacy switchFeedTab (called from .fyt elements) */
function switchFeedTab(tab, el) {
  currentFeedTab = tab;
  document.querySelectorAll('.fyt').forEach(t => t.classList.remove('on'));
  if (el) el.classList.add('on');
  feedPage = 0;
  renderFeedPage(true);
}

/* render433HomeFeed — called after VIDEOS is populated */
function render433HomeFeed() {
  feedPage = 0;
  renderFeedPage(true);
  setupInfiniteScroll();
}

/* Interest-based feed filter using live VIDEOS array */
function getFilteredFeed(tab) {
  let pool = [...VIDEOS];
  const favTeam = (profileData && profileData.favTeam) ? profileData.favTeam.toLowerCase() : '';

  if (tab === 'foryou') {
    // Score: trending + recency + fav team match
    return pool.map(v => {
      let score = 0;
      if ((v.likes || 0) > 10000) score += 40;
      if (favTeam && (v.title || '').toLowerCase().includes(favTeam)) score += 35;
      if ((v.cat || '') === 'NPFL' || (v.competition || '').toLowerCase().includes('nigeria')) score += 20;
      score += (v.likes || 0) / 2000;
      return { ...v, _score: score };
    }).sort((a, b) => b._score - a._score);

  } else if (tab === 'trending') {
    return pool.sort((a, b) => (b.likes || 0) - (a.likes || 0));

  } else if (tab === 'myteam') {
    if (!favTeam) return pool.slice(0, 8);
    const matched = pool.filter(v => (v.title || '').toLowerCase().includes(favTeam) || (v.competition || '').toLowerCase().includes(favTeam));
    return matched.length ? matched : pool.slice(0, 8);

  } else if (tab === 'npfl') {
    return pool.filter(v =>
      (v.cat || '').toLowerCase().includes('npfl') ||
      (v.competition || '').toLowerCase().includes('nigeria') ||
      (v.title || '').toLowerCase().includes('npfl')
    );

  } else {
    return pool;
  }
}

function renderFeedPage(reset) {
  const grid = document.getElementById('home-grid');
  if (!grid) return;

  const feed = getFilteredFeed(currentFeedTab);
  const start = feedPage * FEED_PAGE_SIZE;
  const slice = feed.slice(start, start + FEED_PAGE_SIZE);

  if (reset) {
    // Clear all existing cards but keep streak banner
    const content = grid.closest('.content') || grid.parentElement;
    const banner = document.getElementById('streak-banner');
    content.querySelectorAll('.ps-card, .vcard, .load-more-spinner, .scroll-sentinel, [id="home-grid"] > *').forEach(el => el.remove());
    grid.innerHTML = '';
    if (!banner && typeof renderStreakBanner === 'function') renderStreakBanner();
  }

  if (!slice.length && reset) {
    grid.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text3);font-size:14px;">
      <div style="font-size:48px;margin-bottom:12px;">⚽</div>
      <div style="font-weight:600;">No videos yet</div>
      <div style="font-size:12px;margin-top:6px;">Loading live football highlights…</div>
    </div>`;
    return;
  }

  slice.forEach(v => {
    const hasThumbnail = v.thumbnail && v.thumbnail.length > 10;
    const isTrending = (v.likes || 0) > 10000;
    const isNPFL     = (v.cat === 'NPFL') || (v.competition || '').toLowerCase().includes('nigeria');
    const isUCL      = (v.cat === 'UCL')  || (v.competition || '').toLowerCase().includes('champions');
    const catClass   = isTrending ? 'trending' : isUCL ? 'ucl' : isNPFL ? 'npfl' : '';
    const badgeText  = v.competition || v.cat || 'Football';
    const catColors  = { 'UCL':'#3b82f6','PL':'#6366f1','NPFL':'#16a34a','Trending':'#f43f5e','Nigeria':'#16a34a' };
    const accentColor = catColors[v.cat] || '#10b981';

    const card = document.createElement('div');
    card.className = `ps-card ${catClass}`;
    card.style.cssText = 'margin-bottom:14px;cursor:pointer;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);position:relative;';
    card.onclick = () => openHlPlayerById(String(v.id));

    card.innerHTML = `
      <!-- Thumbnail / preview area -->
      <div style="position:relative;aspect-ratio:16/9;background:linear-gradient(135deg,#0f172a,#1e293b);overflow:hidden;">
        ${hasThumbnail ? `
          <img src="${_h(v.thumbnail)}" alt="${_h(v.title)}"
            style="width:100%;height:100%;object-fit:cover;display:block;"
            loading="lazy"
            onerror="this.style.display='none'">` : `
          <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;">
            <div style="font-size:40px;">${getCatEmoji(v.cat)}</div>
          </div>`}
        <!-- Play button overlay -->
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
          <div style="width:52px;height:52px;background:rgba(16,185,129,0.85);border-radius:50%;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);box-shadow:0 4px 16px rgba(16,185,129,0.4);">
            <svg width="22" height="22" fill="white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
        <!-- Competition badge -->
        <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.7);backdrop-filter:blur(6px);border-radius:8px;padding:3px 9px;font-size:9px;font-weight:700;color:#fff;letter-spacing:.05em;">${badgeText.toUpperCase().slice(0,20)}</div>
        <!-- HD badge -->
        <div style="position:absolute;bottom:8px;right:8px;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);border-radius:6px;padding:2px 7px;font-size:10px;font-weight:700;color:#fff;">▶ HD</div>
        ${isTrending ? '<div style="position:absolute;top:8px;right:8px;background:linear-gradient(90deg,#ff6b35,#f43f5e);color:#fff;font-size:9px;font-weight:800;padding:2px 8px;border-radius:20px;letter-spacing:.04em;">🔥 HOT</div>' : ''}
      </div>
      <!-- Card body -->
      <div style="padding:11px 13px 13px;border-left:3px solid ${accentColor};">
        <div style="display:flex;align-items:flex-start;gap:9px;">
          <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,${accentColor},${accentColor}99);display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">${getCatEmoji(v.cat)}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:13px;color:#0f172a;line-height:1.35;margin-bottom:3px;">${_h(v.title)}</div>
            <div style="font-size:11px;color:#94a3b8;">${_h(v.poster || '@pitchside')} · ${_h(v.date)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;margin-top:9px;padding-top:9px;border-top:1px solid #f1f5f9;">
          <span style="font-size:12px;color:#64748b;display:flex;align-items:center;gap:4px;">
            <svg width="13" height="13" fill="#f43f5e" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            ${formatCount(v.likes || 0)}
          </span>
          <span style="font-size:12px;color:#64748b;display:flex;align-items:center;gap:4px;">
            <svg width="13" height="13" fill="#64748b" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg>
            ${formatCount(v.comments || 0)}
          </span>
          <span style="margin-left:auto;font-size:11px;color:${accentColor};font-weight:700;background:rgba(16,185,129,0.08);padding:2px 8px;border-radius:10px;">${_h(v.cat || 'Football')}</span>
        </div>
      </div>`;

    grid.appendChild(card);
  });

  feedPage++;

  // Infinite scroll sentinel
  const totalFeed = getFilteredFeed(currentFeedTab);
  if (totalFeed.length > feedPage * FEED_PAGE_SIZE) {
    const sentinel = document.createElement('div');
    sentinel.className = 'scroll-sentinel';
    sentinel.id = 'feed-sentinel';
    grid.appendChild(sentinel);
    if (feedObserver) feedObserver.observe(sentinel);
  }
}

function setupInfiniteScroll() {
  if (feedObserver) feedObserver.disconnect();
  feedObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !isFeedLoading) {
        isFeedLoading = true;
        const grid = document.getElementById('home-grid');
        const spinner = document.createElement('div');
        spinner.className = 'load-more-spinner';
        spinner.innerHTML = '<div class="spinner"></div> Loading more…';
        if (grid) grid.appendChild(spinner);
        setTimeout(() => {
          spinner.remove();
          renderFeedPage(false);
          isFeedLoading = false;
        }, 700);
      }
    });
  }, { threshold: 0.1 });

  const sentinel = document.getElementById('feed-sentinel');
  if (sentinel) feedObserver.observe(sentinel);
}

/* ═══════════════════════════════════════════
   WAR ROOM — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// War Room's own generated HTML (chat overlay, sticker picker, action
// sheet) exposes its internal functions on window itself once it loads
// (see war-room.js's header comment) — the one thing that MUST exist
// before that module has necessarily loaded is openWarRoom itself, since
// the button that calls it is created by the eager hook just below,
// which can run the moment ANY match is opened, long before anyone taps
// "Join War Room". Same permanent-stub reasoning as match-detail.js.
let _warRoomModulePromise = null;
function _loadWarRoomModule() {
  if (!_warRoomModulePromise) {
    _warRoomModulePromise = import('./war-room.js');
  }
  return _warRoomModulePromise;
}
window.openWarRoom = function (...args) {
  return _loadWarRoomModule().then(mod => mod.openWarRoom(...args));
};


/* ═══════════════════════════════════════════
   HOOK WAR ROOM INTO LIVE MATCH TAPS
═══════════════════════════════════════════ */
// Override openMatchDetail to also offer War Room for live matches
const _origOpenMatchDetail = window.openMatchDetail;
window.openMatchDetail = function(matchId, title) {
  _origOpenMatchDetail && _origOpenMatchDetail(matchId, title);
  // Add War Room button to overlay only AFTER the real match card has
  // finished rendering (i.e. the loading spinner is gone). Polling avoids
  // the previous race where a fixed setTimeout fired before the fetch
  // completed, and the button got wiped out when body.innerHTML was
  // later replaced with the real match data.
  let attempts = 0;
  const maxAttempts = 40; // ~10s max wait (40 * 250ms)
  const tryAddBtn = () => {
    attempts++;
    const body = document.getElementById('match-ov-body');
    if (!body) return;

    // Treat a completely empty body the same as .ov-loading: on the
    // first tap of a session, match-detail.js is still being fetched
    // over the network and hasn't written anything into body yet — an
    // empty body here does NOT mean rendering is done, it means it
    // hasn't started. Without this check, the button could get injected
    // into the empty div and then immediately wiped out the moment the
    // real card's body.innerHTML = ... landed a moment later (which is
    // exactly why this only ever failed on the first tap of a session —
    // subsequent taps reuse the already-loaded, near-instant module).
    const stillLoading = body.querySelector('.ov-loading') || body.children.length === 0;
    if (stillLoading) {
      if (attempts < maxAttempts) setTimeout(tryAddBtn, 250);
      return;
    }

    if (body.querySelector('.wr-launch-btn')) return;
    const btn = document.createElement('div');
    btn.className = 'wr-launch-btn';
    btn.style.cssText = 'margin:0 16px 16px;';
    btn.innerHTML = `<button onclick="openWarRoom('${matchId}','${title}')"
      style="width:100%;padding:14px;background:linear-gradient(135deg,#0a0f1e,#0d1f16);
      border:1px solid rgba(16,185,129,0.4);border-radius:12px;color:#10b981;
      font-size:14px;font-weight:700;font-family:'DM Sans',sans-serif;cursor:pointer;
      display:flex;align-items:center;justify-content:center;gap:10px;">
      <div style="width:8px;height:8px;background:#f43f5e;border-radius:50%;animation:blink 1s infinite;"></div>
      Join War Room — Live Chat
    </button>`;
    body.appendChild(btn);
  };
  setTimeout(tryAddBtn, 250);
};


/* ── Quick Post (green + button) ─────────────────────────────────────────────
   Opens a caption sheet → user writes caption → taps Upload → Cloudinary widget
   opens → on success saves to Firestore & refreshes feed.
   publishPost() already does all the heavy lifting — we just feed it the caption.
──────────────────────────────────────────────────────────────────────────────── */
/* ═══════════════════════════════════════════
   POST CREATOR — editor & publish
═══════════════════════════════════════════ */

const PC_FILTERS = [
  {id:'normal',  label:'Normal',  emoji:'🖼️',  css:'none'},
  {id:'vivid',   label:'Vivid',   emoji:'🌈',  css:'saturate(1.8) contrast(1.1)'},
  {id:'cool',    label:'Cool',    emoji:'❄️',  css:'hue-rotate(190deg) saturate(1.3)'},
  {id:'warm',    label:'Warm',    emoji:'🌅',  css:'sepia(.35) saturate(1.4) brightness(1.05)'},
  {id:'mono',    label:'Mono',    emoji:'⬛',  css:'grayscale(1)'},
  {id:'fade',    label:'Fade',    emoji:'☁️',  css:'brightness(1.15) saturate(.7) contrast(.85)'},
  {id:'drama',   label:'Drama',   emoji:'🎭',  css:'contrast(1.4) saturate(.9) brightness(.9)'},
  {id:'golden',  label:'Golden',  emoji:'🌟',  css:'sepia(.6) saturate(1.6) brightness(1.05)'},
  {id:'neon',    label:'Neon',    emoji:'💜',  css:'hue-rotate(260deg) saturate(2) brightness(1.1)'},
  {id:'vintage', label:'Vintage', emoji:'📷',  css:'sepia(.5) contrast(1.1) brightness(.95) saturate(.8)'},
];
const PC_STICKERS = ['⚽','🥅','🏆','🔥','❤️','😍','😭','🤯','👏','💯','🎉','🙌','⭐','🏟️','🎽','👟','🧤','🥇','🪃','🎯','⚡','🫶','🤾','💪','🏃','🎤'];
const PC_HASHTAGS = ['#Football','#PitchSide','#Goals','#Highlights','#UCL','#PremierLeague','#NPFL','#MatchDay','#LaLiga','#SuperEagles','#AFCON','#GOAT'];
const PC_MUSIC    = [
  {name:'Crowd Roar Anthem',    artist:'PitchSide Sounds', emoji:'🏟️'},
  {name:'Victory March',        artist:'Stadium Classics',  emoji:'🏆'},
  {name:'Goal Celebration Mix', artist:'Football Vibes',    emoji:'⚽'},
  {name:'Champions Intro',      artist:'Epic Sports',       emoji:'⭐'},
  {name:'Ultras Chant Vol.1',   artist:'The Kop',           emoji:'🎺'},
  {name:'Dribble Beat',         artist:'Street Football',   emoji:'🎧'},
];
const PC_SPEEDS   = ['0.5x','0.75x','1x','1.5x','2x'];

let _pcFile        = null;
let _pcFilter      = 'normal';
let _pcSticker     = '';
let _pcSpeed       = '1x';
let _pcMusic       = '';
let _pcTaggedMatch = ''; // FEATURE 4: match tagging

function openQuickPost() {
  if (!psRequireLogin('Sign in to post')) return;
  const ts = document.getElementById('pc-type-selector');
  const fp = document.getElementById('pc-file-picker');
  if (ts) ts.style.display = 'none';        // player option removed — everyone posts as a fan
  if (fp) fp.style.display = 'block';
  const _banner = document.getElementById('pc-limit-banner');
  if (_banner) _banner.textContent = '👥 Fan Clip — Max 60 seconds';

  const _fanBtn    = document.getElementById('pc-type-fan');
  const _playerBtn = document.getElementById('pc-type-player');
  if (_fanBtn)    { _fanBtn.style.border    = '2px solid rgba(255,255,255,0.1)'; _fanBtn.style.background    = 'rgba(255,255,255,0.04)'; }
  if (_playerBtn) { _playerBtn.style.border = '2px solid rgba(255,255,255,0.1)'; _playerBtn.style.background = 'rgba(255,255,255,0.04)'; }
  window._hlIsPlayerPost = false;

  // Reset state
  _pcFile = null; _pcFilter = 'normal'; _pcSticker = ''; _pcSpeed = '1x'; _pcMusic = ''; _pcTaggedMatch = '';
  const pc = document.getElementById('post-creator');
  if (pc) pc.classList.add('open');

  const psp = document.getElementById('pc-step-pick');
  const pse = document.getElementById('pc-step-edit');
  if (psp) psp.style.display = 'flex';
  if (pse) {
    pse.style.display = 'none';
    pse.classList.remove('active');
  }

  if (typeof _pcBuildFilters === 'function') _pcBuildFilters();
  if (typeof _pcBuildStickers === 'function') _pcBuildStickers();
  if (typeof _pcBuildSpeeds === 'function') _pcBuildSpeeds();
  if (typeof _pcBuildMusic === 'function') _pcBuildMusic();
  if (typeof _pcBuildHashtags === 'function') _pcBuildHashtags();
}

function closeQuickPost() {
  document.getElementById('post-creator').classList.remove('open');
  const vid = document.getElementById('pc-preview-video');
  if (vid) { vid.pause(); vid.src = ''; }
  // Reset post type to fan
  window._hlIsPlayerPost = false;
  setPostType('fan');
}

function triggerFilePick(openTab) {
  window._pcOpenTab = openTab || 'caption';
  // If file already chosen, just switch panel
  if (_pcFile && openTab) { pcShowPanel(openTab); return; }
  let fi = document.getElementById('_ps_file_input');
  if (!fi) {
    fi = document.createElement('input');
    fi.type = 'file'; fi.id = '_ps_file_input';
    fi.accept = 'video/*,image/*';
    fi.style.cssText = 'position:fixed;top:-999px;left:-999px;opacity:0;';
    document.body.appendChild(fi);
    fi.addEventListener('change', _pcFileChosen);
  }
  fi.value = '';
  fi.click();
}

function _pcFileChosen() {
  const fi = document.getElementById('_ps_file_input');
  const file = fi && fi.files && fi.files[0];
  if (!file) return;

  const isVideo = file.type.startsWith('video/');
  if (isVideo) {
    _pcFile = file;
    _pcLoadPreview(file);
    return;
  }
  _pcFile = file;
  _pcLoadPreview(file);
}

function _pcLoadPreview(file) {
  const url = URL.createObjectURL(file);
  const isVideo = file.type.startsWith('video/');

  // Show preview in the edit step
  const vid = document.getElementById('pc-preview-video');
  const img = document.getElementById('pc-preview-img');
  const ph  = document.getElementById('pc-preview-ph');

  if (isVideo) {
    vid.src = url;
    vid.style.display = 'block';
    if (img) img.style.display = 'none';
    if (ph)  ph.style.display  = 'none';
  } else {
    img.src = url;
    img.style.display = 'block';
    if (vid) vid.style.display = 'none';
    if (ph)  ph.style.display  = 'none';
  }

  // Switch to the edit step inside post-creator
  document.getElementById('pc-step-pick').style.display = 'none';
  const editStep = document.getElementById('pc-step-edit');
  editStep.style.display = 'flex';
  editStep.classList.add('active');
  // Open the tab that was requested (or caption by default)
  pcShowPanel(window._pcOpenTab || 'caption');
}

function pcBackToPick() {
  document.getElementById('pc-step-pick').style.display = 'flex';
  document.getElementById('pc-step-edit').style.display = 'none';
  document.getElementById('pc-step-edit').classList.remove('active');
  const vid = document.getElementById('pc-preview-video');
  if (vid) { vid.pause(); vid.src = ''; }
  _pcFile = null;
}

function _pcBuildFilters() {
  const strip = document.getElementById('pc-filter-strip');
  if (!strip) return;
  strip.innerHTML = PC_FILTERS.map(f => `
    <div class="pc-filter-chip ${f.id === _pcFilter ? 'on' : ''}" onclick="pcSetFilter('${f.id}','${f.css}')">
      <div class="pc-filter-thumb" style="filter:${f.css}">${f.emoji}</div>
      <div class="pc-filter-name">${f.label}</div>
    </div>`).join('');
}

function pcSetFilter(id, css) {
  _pcFilter = id;
  const vid = document.getElementById('pc-preview-video');
  const img = document.getElementById('pc-preview-img');
  if (vid) vid.style.filter = css;
  if (img) img.style.filter = css;
  _pcBuildFilters();
}

function pcShowPanel(name) {
  ['caption','stickers','speed','music'].forEach(p => {
    document.getElementById('pcp-' + p).style.display = p === name ? '' : 'none';
    const btn = document.getElementById('pct-' + p);
    if (btn) btn.classList.toggle('on', p === name);
  });
}

function _pcBuildStickers() {
  const grid = document.getElementById('pc-sticker-grid');
  if (!grid) return;
  grid.innerHTML = PC_STICKERS.map(s => `
    <div class="pc-sticker ${_pcSticker===s?'picked':''}" onclick="pcPickSticker('${s}')">${s}</div>`).join('');
}
function pcPickSticker(s) {
  _pcSticker = (_pcSticker === s) ? '' : s;
  _pcBuildStickers();
  const prev = document.getElementById('pc-sticker-preview');
  if (prev) prev.textContent = _pcSticker ? 'Selected: ' + _pcSticker + '  (will appear on your post)' : '';
}

function _pcBuildSpeeds() {
  const row = document.getElementById('pc-speed-row');
  if (!row) return;
  row.innerHTML = PC_SPEEDS.map(s => `
    <button class="pc-speed-btn ${_pcSpeed===s?'on':''}" onclick="pcSetSpeed('${s}')">${s}</button>`).join('');
}
function pcSetSpeed(s) { _pcSpeed = s; _pcBuildSpeeds(); }

function _pcBuildMusic() {
  const list = document.getElementById('pc-music-list');
  if (!list) return;
  list.innerHTML = PC_MUSIC.map(m => `
    <div onclick="pcSetMusic('${m.name}')" style="display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer;">
      <div style="font-size:24px;">${m.emoji}</div>
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;color:${_pcMusic===m.name?'#10b981':'#fff'};">${m.name}</div>
        <div style="font-size:11px;color:rgba(255,255,255,.4);">${m.artist}</div>
      </div>
      ${_pcMusic===m.name?'<div style="color:#10b981;font-size:18px;">✓</div>':''}
    </div>`).join('');
}
function pcSetMusic(name) { _pcMusic = (_pcMusic===name)?'':name; _pcBuildMusic(); }

function _pcBuildHashtags() {
  const row = document.getElementById('pc-hashtags');
  if (!row) return;
  row.innerHTML = PC_HASHTAGS.map(h => `
    <div class="pc-hashtag" onclick="pcAddHashtag('${h}')">${h}</div>`).join('');
}
function pcAddHashtag(tag) {
  const ta = document.getElementById('pc-caption-inp');
  if (!ta) return;
  const cur = ta.value;
  ta.value = cur + (cur && !cur.endsWith(' ') ? ' ' : '') + tag + ' ';
  ta.focus();
}

/* ── FEATURE 4: Match Tagging ── */
function _pcBuildMatchTags() {
  const list = document.getElementById('pc-match-tag-list');
  if (!list) return;

  // Pull live matches from lsData (the same data used in Live Scores page)
  let matches = [];
  (lsData || []).forEach(group => {
    (group.matches || []).forEach(m => {
      matches.push({ ...m, league: group.league });
    });
  });

  if (!matches.length) {
    list.innerHTML = `<div style="padding:12px 14px;font-size:12px;color:rgba(255,255,255,.4);">No live data available — open Live Scores first.</div>`;
    return;
  }

  list.innerHTML = matches.slice(0, 20).map(m => {
    const hasScore = m.scoreH !== null && m.scoreA !== null;
    const score = hasScore ? `${m.scoreH}–${m.scoreA}` : 'vs';
    const st = m.status;
    const isLive = st !== 'FT' && st !== 'NS';
    const statusCls = isLive ? 'mti-live' : st === 'FT' ? 'mti-ft' : 'mti-ns';
    const label = `${m.home.name} ${score} ${m.away.name}`;
    const isSelected = _pcTaggedMatch === label;
    return `
      <div class="match-tag-item ${isSelected ? 'selected' : ''}" onclick="pcTagMatch('${escapeAttr(label)}','${escapeAttr(m.league || '')}')">
        <div class="mti-teams">
          <div class="mti-team">${m.home.name}</div>
          <div class="mti-team">${m.away.name}</div>
        </div>
        <div class="mti-score">${score}</div>
        <span class="mti-status ${statusCls}">${isLive ? st : st === 'FT' ? 'FT' : m.time || 'NS'}</span>
      </div>`;
  }).join('');
}

function pcToggleMatchPicker() {
  const list = document.getElementById('pc-match-tag-list');
  if (!list) return;
  const isOpen = list.classList.contains('open');
  if (!isOpen) {
    _pcBuildMatchTags();
    list.classList.add('open');
    document.getElementById('pc-match-tag-chevron').textContent = '▲';
  } else {
    list.classList.remove('open');
    document.getElementById('pc-match-tag-chevron').textContent = '▼';
  }
}

function pcTagMatch(label, league) {
  _pcTaggedMatch = _pcTaggedMatch === label ? '' : label;
  _pcBuildMatchTags();
  // Update display badge
  const display = document.getElementById('pc-tagged-match-display');
  if (display) {
    if (_pcTaggedMatch) {
      display.style.display = 'flex';
      document.getElementById('pc-tagged-match-text').textContent = '⚽ ' + _pcTaggedMatch;
    } else {
      display.style.display = 'none';
    }
  }
  // Close picker
  const list = document.getElementById('pc-match-tag-list');
  if (list) { list.classList.remove('open'); }
  const chevron = document.getElementById('pc-match-tag-chevron');
  if (chevron) chevron.textContent = '▼';
  if (_pcTaggedMatch) showToast('Tagged: ' + _pcTaggedMatch);
}

function pcClearMatchTag() {
  _pcTaggedMatch = '';
  const display = document.getElementById('pc-tagged-match-display');
  if (display) display.style.display = 'none';
}

async function pcPublish() {
  if (!_pcFile) { showToast('Please choose a file first'); return; }
  if (!_checkRateLimit('post', 20000, 'Give it a bit before posting again')) return;
  const caption = (document.getElementById('pc-caption-inp').value || '').trim();
  const btn = document.getElementById('pc-pub-btn');
  btn.disabled = true;

  const upDiv  = document.getElementById('pc-uploading');
  const upProg = document.getElementById('pc-up-progress');
  upDiv.classList.add('show');
  upProg.textContent = 'Preparing upload…';

  // ── File size check (warn for large files on slow connections) ──
  const fileMB = _pcFile.size / (1024 * 1024);
  if (fileMB > 200) {
    upDiv.classList.remove('show');
    btn.disabled = false;
    showToast('⚠️ File too large (max 200MB). Please trim your video first.');
    return;
  }

  // ── Helper: capture a thumbnail frame from the video file (R2 has no auto-thumbnail like Cloudinary did) ──
  function _captureVideoThumbnail(file) {
    return new Promise((resolve) => {
      let settled = false;
      let videoEl;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(videoEl.src); } catch(e){}
        try { videoEl.remove(); } catch(e){}
        resolve(result);
      };
      try {
        videoEl = document.createElement('video');
        videoEl.preload = 'metadata';
        videoEl.muted = true;
        videoEl.playsInline = true;
        // Must be attached to the DOM (off-screen) — on many mobile browsers,
        // a detached <video> element never reliably fires 'seeked', which was
        // causing thumbnail capture to silently fail and fall back to a black box.
        videoEl.style.position = 'fixed';
        videoEl.style.top = '-9999px';
        videoEl.style.left = '-9999px';
        videoEl.style.width = '1px';
        videoEl.style.height = '1px';
        document.body.appendChild(videoEl);
        videoEl.src = URL.createObjectURL(file);

        videoEl.onloadedmetadata = () => {
          // Seek only once metadata (duration/dimensions) is actually known
          videoEl.currentTime = Math.min(0.3, (videoEl.duration || 1) / 2);
        };
        videoEl.onseeked = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 400 * (videoEl.videoHeight / videoEl.videoWidth || 1);
            canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => finish(blob || null), 'image/jpeg', 0.8);
          } catch (e) { finish(null); }
        };
        videoEl.onerror = () => finish(null);
        setTimeout(() => finish(null), 5000); // safety timeout
      } catch (e) { resolve(null); }
    });
  }

  // ── Helper: poll Cloudflare Stream until the uploaded video has finished
  //    transcoding (typically a few seconds to ~1 min depending on length) ──
  function _streamPollUntilReady(uid, onProgress) {
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const MAX_WAIT_MS = 3 * 60 * 1000; // give up after 3 minutes

      const poll = async () => {
        if (Date.now() - startedAt > MAX_WAIT_MS) {
          reject(new Error('STREAM_TIMEOUT'));
          return;
        }
        try {
          const r = await fetch(`/api/stream-status?uid=${encodeURIComponent(uid)}`, { headers: await window._psAuthHeaders() });
          const data = await r.json();
          if (!r.ok) { reject(new Error('STREAM_STATUS_ERROR')); return; }

          if (data.state === 'error') {
            reject(new Error('STREAM_PROCESSING_ERROR'));
            return;
          }
          if (data.ready) {
            resolve(data);
            return;
          }
          if (onProgress) onProgress();
          setTimeout(poll, 2500);
        } catch (e) {
          reject(new Error('STREAM_STATUS_ERROR'));
        }
      };
      poll();
    });
  }

  // ── Helper: upload a video directly to Cloudflare Stream (transcodes into
  //    multiple quality renditions automatically — replaces raw R2 upload
  //    for videos only; images still go straight to R2, see _doUpload) ──
  function _doStreamUpload(file) {
    return new Promise(async (resolve, reject) => {
      try {
        // Step 1: ask our backend for a one-time Stream direct-upload URL
        const presignRes = await fetch('/api/stream-upload-url', { method: 'POST', headers: await window._psAuthHeaders() });
        const presignData = await presignRes.json();
        if (!presignRes.ok || !presignData.uploadURL) {
          reject(new Error('STREAM_PRESIGN:' + (presignData.error || 'Could not get Stream upload URL')));
          return;
        }

        // Step 2: upload the file directly to Cloudflare Stream
        const form = new FormData();
        form.append('file', file);

        const xhr = new XMLHttpRequest();
        const TIMEOUT_MS = 10 * 60 * 1000; // Generous timeout for large videos on Nigerian networks
        const timer = setTimeout(() => {
          xhr.abort();
          reject(new Error('TIMEOUT'));
        }, TIMEOUT_MS);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && upProg) {
            const pct = Math.round((e.loaded / e.total) * 100);
            upProg.textContent = 'Uploading… ' + pct + '%  (' + (fileMB * pct / 100).toFixed(1) + ' / ' + fileMB.toFixed(1) + ' MB)';
          }
        };

        xhr.onload = async () => {
          clearTimeout(timer);
          if (xhr.status < 200 || xhr.status >= 300) {
            const snippet = (xhr.responseText || '').slice(0, 200);
            reject(new Error('STREAM_UPLOAD:' + xhr.status + ' - ' + (snippet || 'no response body')));
            return;
          }
          // Step 3: wait for Cloudflare to finish transcoding before we use it
          try {
            upProg.textContent = 'Processing video…';
            const ready = await _streamPollUntilReady(presignData.uid, () => {
              upProg.textContent = 'Processing video… almost there';
            });
            resolve({
              secure_url: ready.hlsUrl,
              public_id: presignData.uid,
              streamUid: presignData.uid,
              format: 'hls',
              duration: null,
              thumbnail_url: ready.thumbnail,
            });
          } catch (e) {
            reject(e);
          }
        };

        xhr.onerror = () => {
          clearTimeout(timer);
          reject(new Error('STREAM_UPLOAD:0 - Request blocked before reaching Cloudflare (network/CORS)'));
        };
        xhr.onabort = () => reject(new Error('TIMEOUT'));
        xhr.open('POST', presignData.uploadURL);
        xhr.send(form);
      } catch (e) {
        reject(new Error('NETWORK'));
      }
    });
  }

  // ── Helper: single upload attempt with progress — uploads DIRECTLY to Cloudflare R2 ──
  function _doUpload(file, resourceType) {
    // Fail fast and honestly if there's genuinely no connection, instead of
    // making the person wait out a multi-minute timeout to learn that.
    if (!navigator.onLine) {
      return Promise.reject(new Error('OFFLINE: You appear to be offline — check your connection and try again'));
    }
    // Videos go through Cloudflare Stream (adaptive quality + transcoding).
    // Images keep using the existing direct-to-R2 flow — no change there.
    if (resourceType === 'video') {
      // If Cloudflare Stream isn't available (not configured / billing), fall
      // back to a plain R2 upload instead of failing the whole post.
      return _doStreamUpload(file).catch(err => {
        if (String((err && err.message) || '').startsWith('STREAM_PRESIGN:')) return _doR2Upload(file);
        throw err;
      });
    }
    return _doR2Upload(file);
  }
  function _doR2Upload(file) {
    return new Promise(async (resolve, reject) => {
      try {
        // Step 1: ask our backend for a presigned upload URL (no file bytes sent yet)
        const presignRes = await fetch('/api/r2-upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await window._psAuthHeaders()) },
          body: JSON.stringify({ fileName: file.name, fileType: file.type, fileSize: file.size }),
        });
        const presignData = await presignRes.json();
        if (!presignRes.ok || !presignData.uploadUrl) {
          reject(new Error('CLOUDINARY:' + (presignData.error || 'Could not get upload URL')));
          return;
        }

        // Step 2: upload the actual file directly to R2 using that presigned URL
        const xhr = new XMLHttpRequest();
        const TIMEOUT_MS = 10 * 60 * 1000; // Generous timeout: 10 min for large videos on Nigerian networks
        const timer = setTimeout(() => {
          xhr.abort();
          reject(new Error('TIMEOUT'));
        }, TIMEOUT_MS);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && upProg) {
            const pct = Math.round((e.loaded / e.total) * 100);
            upProg.textContent = 'Uploading… ' + pct + '%  (' + (fileMB * pct / 100).toFixed(1) + ' / ' + fileMB.toFixed(1) + ' MB)';
          }
        };

        xhr.onload = () => {
          clearTimeout(timer);
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({
              secure_url: presignData.publicUrl,
              public_id: presignData.objectKey,
              format: (file.name.split('.').pop() || '').toLowerCase(),
              duration: null,
              thumbnail_url: null,
            });
          } else {
            // TEMP DEBUG: surface the real R2 status + response so we can see the actual rejection reason
            const snippet = (xhr.responseText || '').slice(0, 200);
            console.error('[R2 DEBUG] status:', xhr.status, 'response:', snippet);
            reject(new Error('R2DEBUG:' + xhr.status + ' - ' + (snippet || 'no response body')));
          }
        };

        xhr.onerror = () => {
          clearTimeout(timer);
          console.error('[R2 DEBUG] xhr.onerror fired - likely CORS block or network failure, status:', xhr.status);
          reject(new Error('R2DEBUG:0 - Request blocked before reaching server (likely CORS)'));
        };
        xhr.onabort = () => reject(new Error('TIMEOUT'));
        xhr.open('PUT', presignData.uploadUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      } catch (e) {
        reject(new Error('NETWORK'));
      }
    });
  }

  // ── Upload with auto-retry (up to 3 attempts) ──
  const resourceType = _pcFile.type.startsWith('video/') ? 'video' : 'image';
  let info = null;
  let lastErr = '';
  const MAX_ATTEMPTS = 3;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      if (attempt > 1) {
        upProg.textContent = `Retrying… attempt ${attempt} of ${MAX_ATTEMPTS}`;
        await new Promise(r => setTimeout(r, 2000 * attempt)); // wait before retry
      } else {
        upProg.textContent = 'Uploading… 0%';
      }
      info = await _doUpload(_pcFile, resourceType);
      break; // success — exit retry loop
    } catch(err) {
      lastErr = err.message;
      console.warn(`[PC] Upload attempt ${attempt} failed:`, lastErr);

      if (lastErr.startsWith('OFFLINE:')) {
        // No point burning 3 retries with backoff delays if we're not even
        // connected — fail immediately with a clear, honest message.
        upDiv.classList.remove('show');
        btn.disabled = false;
        showToast('📡 ' + lastErr.replace('OFFLINE: ', ''));
        return;
      }

      if (lastErr.startsWith('CLOUDINARY:')) {
        // Cloudinary rejected the file — no point retrying (wrong preset, file type, etc.)
        const friendlyMsg = lastErr.includes('preset') || lastErr.includes('upload_preset')
          ? '⚠️ Upload config error. Please contact support.'
          : '⚠️ Cloudinary rejected the file: ' + lastErr.replace('CLOUDINARY:','');
        upDiv.classList.remove('show');
        btn.disabled = false;
        showToast(friendlyMsg);
        return;
      }

      if (lastErr.startsWith('STREAM_PRESIGN:') || lastErr === 'STREAM_PROCESSING_ERROR') {
        // Stream rejected the file or failed to process it — retrying won't help
        upDiv.classList.remove('show');
        btn.disabled = false;
        showToast('⚠️ Video processing failed. Try a different file or format.');
        return;
      }

      if (lastErr === 'STREAM_TIMEOUT') {
        upDiv.classList.remove('show');
        btn.disabled = false;
        showToast('⏱️ Video is taking longer than usual to process. Check back in a minute.');
        return;
      }

      if (attempt === MAX_ATTEMPTS) {
        // All attempts failed
        upDiv.classList.remove('show');
        btn.disabled = false;
        if (lastErr === 'TIMEOUT') {
          showToast('⏱️ Upload timed out after 3 tries. Check your connection and try a shorter video.');
        } else if (lastErr === 'NETWORK') {
          showToast('📡 No internet connection. Please check your network and try again.');
        } else if (lastErr.startsWith('R2DEBUG:')) {
          // TEMP DEBUG: shows the real R2 rejection reason so we can diagnose it
          console.error('[Upload] storage rejected:', lastErr);
          showToast('⚠️ Upload was rejected. Check the file type/size and try again.');
        } else if (lastErr.startsWith('STREAM_UPLOAD:')) {
          console.error('[Upload] stream rejected:', lastErr);
          showToast('⚠️ Video upload failed. Please try again.');
        } else {
          console.error('[Upload] failed:', lastErr);
          showToast('❌ Upload failed after 3 attempts. Please try again.');
        }
        return;
      }
      // else loop continues to next attempt
    }
  }
if (!info) return; // safety guard

  try {
    upProg.textContent = 'Saving to your feed…';

    const rawUrl    = info.secure_url;
    // R2 doesn't support Cloudinary-style URL transforms — use the raw URL directly
    const mediaUrl  = rawUrl;
    const mediaType = resourceType;
    const finalTitle = (caption || 'My PitchSide Moment ⚽') + (_pcSticker ? ' ' + _pcSticker : '') + (_pcTaggedMatch ? ` 📍 ${_pcTaggedMatch}` : '');

    // For videos, capture a real thumbnail frame client-side (R2 has no auto-thumbnail like Cloudinary did)
    let capturedThumbUrl = null;
    if (mediaType === 'video') {
      try {
        const thumbBlob = await _captureVideoThumbnail(_pcFile);
        if (thumbBlob) {
          const thumbPresignRes = await fetch('/api/r2-upload-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(await window._psAuthHeaders()) },
            body: JSON.stringify({ fileName: 'thumb_' + Date.now() + '.jpg', fileType: 'image/jpeg', fileSize: thumbBlob.size }),
          });
          const thumbPresignData = await thumbPresignRes.json();
          if (thumbPresignRes.ok && thumbPresignData.uploadUrl) {
            await fetch(thumbPresignData.uploadUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'image/jpeg' },
              body: thumbBlob,
            });
            capturedThumbUrl = thumbPresignData.publicUrl;
          }
        }
      } catch (e) { console.warn('[PC] Thumbnail capture/upload failed:', e); }
    }

    // Save to Firestore
    const { addDoc, collection, serverTimestamp, db: _db } = window._psFs || {};
    const _cu = window._psCurrentUser;
    let docId = 'local_' + Date.now();

    if (addDoc && _db) {
      try {
        const postData = {
          title: finalTitle, mediaUrl, mediaType,
          publicId: info.public_id, format: info.format,
          duration: info.duration || null,
          streamUid: info.streamUid || null,
          thumbnail: capturedThumbUrl || (mediaType === 'video' ? 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E' : mediaUrl),
          poster: _getPosterHandle(),
          userId: (_cu && _cu.uid) || 'anonymous',
          userName: (profileData && profileData.name) || 'PitchSide User',
          posterAvatar: (profileData && profileData.avatarUrl) || '',
          cat: 'Trending', likes: 0, comments: 0, userPost: true, playerPost: window._hlIsPlayerPost || false,
          filter: _pcFilter, speed: _pcSpeed, sticker: _pcSticker, music: _pcMusic,
          taggedMatch: _pcTaggedMatch || null,
          createdAt: serverTimestamp(),
        };
        const docRef = await addDoc(collection(_db, 'posts'), postData);
        docId = docRef.id;
      } catch(e) {
        console.error('[PC] Firestore save failed:', e);
        upDiv.classList.remove('show');
        btn.disabled = false;
        showToast('⚠️ Your video uploaded but the post could not be saved. Please try posting again.');
        return;
      }
    } else {
      upDiv.classList.remove('show');
      btn.disabled = false;
      showToast('⚠️ Not connected yet — please try again in a moment.');
      return;
    }

    // Add to local VIDEOS immediately so it appears in feed
    const thumbUrl = mediaType === 'video'
  ? (capturedThumbUrl || 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%E2%9A%BD%3C/text%3E%3C/svg%3E')
  : (capturedThumbUrl || mediaUrl);

const localVideo = {
      id: 'fs_' + docId,
      title: finalTitle,
      date: new Date().toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}),
      cat: 'Trending',
      src: mediaType === 'video' ? mediaUrl : '',
      streamUid: info.streamUid || null,
      thumbnail: thumbUrl,
      embed: '', embedUrl: mediaType === 'video' ? mediaUrl : '',
      userPost: true,
      userId: (_cu && _cu.uid) || 'anonymous',  // ← ADD THIS LINE
      mediaType: mediaType,
      isImage: mediaType === 'image',
      poster: _getPosterHandle(),
      avatarSeed: 'user',
      likes: 0, comments: 0,
      music: _pcMusic || null,
      fromAPI: false,
    };
    VIDEOS.unshift(localVideo);

    // (No localStorage copy of posts: the account's real posts live in Firestore.)
    if (_psMyPostCount !== null) _psMyPostCount += 1;
    updateProfileStats();
    _psRefreshMyVideoCount();

    upDiv.classList.remove('show');
    btn.disabled = false;
    closeQuickPost();

    // Update video map immediately so new post is clickable right away
    if (!window._hlVideoMap) window._hlVideoMap = {};
    window._hlVideoMap[String(localVideo.id)] = localVideo;

    // Single re-render after posting (not multiple)
    refreshAllVideoGrids();

    // Go to explore feed after posting
    const exploreNav = document.querySelector('.nav-item');
    switchPage('explore', exploreNav);
    setTimeout(() => showToast('🎉 Posted successfully!'), 300);

  } catch(err) {
    console.error('[PC] Upload failed:', err);
    const _upDiv2 = document.getElementById('pc-uploading');
    const _btn2   = document.getElementById('pc-pub-btn');
    if (_upDiv2) _upDiv2.classList.remove('show');
    if (_btn2)   _btn2.disabled = false;
    const msg = err && err.name === 'AbortError'
      ? 'Upload timed out — check your connection and try again'
      : 'Upload failed — please try again';
    showToast(msg);
  }
}

// Legacy submitQuickPost kept for any remaining references
function submitQuickPost() { pcPublish(); }

// Expose to window
window.openQuickPost   = openQuickPost;
window.closeQuickPost  = closeQuickPost;
window.submitQuickPost = submitQuickPost;
window.triggerFilePick = triggerFilePick;
window.pcBackToPick    = pcBackToPick;
window.pcSetFilter     = pcSetFilter;
window.pcShowPanel     = pcShowPanel;
window.pcPickSticker   = pcPickSticker;
window.pcSetSpeed      = pcSetSpeed;
window.pcSetMusic      = pcSetMusic;
window.pcAddHashtag    = pcAddHashtag;
window.pcPublish       = pcPublish;
window.pcToggleMatchPicker = pcToggleMatchPicker;
window.pcTagMatch          = pcTagMatch;
window.pcClearMatchTag     = pcClearMatchTag;
// openAiInsight/closeAiInsight are now lazy-loaded — see the
// PITCHSIDE AI — LAZY MODULE LOADER stub block earlier in this file.

/* ── My Videos overlay ── */
function openMyVideos() {
  const overlay = document.getElementById('my-videos-overlay');
  if (!overlay) return;
  overlay.classList.add('open');
  _renderMyVideos();
}

function closeMyVideos() {
  const overlay = document.getElementById('my-videos-overlay');
  if (overlay) overlay.classList.remove('open');
}

const _MV_PAGE_SIZE = 24;
let _mvPageCursor = null;
let _mvHasMorePages = false;
let _mvPagePromise = null;
let _mvPageUid = '';

function _renderMyVideos() {
  const body = document.getElementById('mv-body');
  if (!body) return;

  const currentUid = window._psAuth?.currentUser?.uid || '';

  // Show loading state
  body.className = 'mv-grid';
  body.innerHTML = `<div class="mv-loading"><div style="font-size:26px;margin-bottom:6px;">⏳</div>Loading your videos…</div>`;
  body.style.cssText = '';

  // Load from Firebase posts collection (most accurate)
  const fsApi = window._psFs;
  const db    = window._psDb;

  if (fsApi && db && currentUid) {
    const { collection, query, where, orderBy, limit, getDocs } = fsApi;
    _mvPageUid = currentUid;
    _mvPageCursor = null;
    _mvHasMorePages = false;
    getDocs(
      query(collection(db, 'posts'), where('userId', '==', currentUid), orderBy('createdAt', 'desc'), limit(_MV_PAGE_SIZE))
    ).then(snap => {
      const firebaseVids = snap.docs.map(_psPostDocToVideo);
      _mvPageCursor = snap.docs[snap.docs.length - 1] || null;
      _mvHasMorePages = snap.docs.length === _MV_PAGE_SIZE;
      if (!window._hlVideoMap) window._hlVideoMap = {};
      firebaseVids.forEach(v => { window._hlVideoMap[String(v.id)] = v; });
      _psMyPostCount = firebaseVids.length;
      updateProfileStats();

      const myVids = firebaseVids.filter(v => v.mediaType !== 'image' && v.isImage !== true);
      window._mvCurrentList = myVids;
      _renderMyVideosList(body, myVids);

    }).catch(err => {
      // Fallback to local VIDEOS
      console.error('Firebase My Videos error:', err);
      const myVids = VIDEOS.filter(v =>
        v.userPost && (v.userId === currentUid || !currentUid)
          && v.mediaType !== 'image' && v.isImage !== true
      );
      window._mvCurrentList = myVids;
      _renderMyVideosList(body, myVids);
    });

  } else {
    // No Firebase — use local VIDEOS
    const myVids = VIDEOS.filter(v => v.userPost);
    window._mvCurrentList = myVids;
    _renderMyVideosList(body, myVids);
  }
}

function _renderMyVideosList(body, myVids) {
  if (!myVids.length) {
    body.innerHTML = `<div class="mv-empty" style="grid-column:1/-1;">
      <div class="mv-empty-icon">🎬</div>
      <div class="mv-empty-text">No videos yet.<br>Tap the green + button to post your first moment!</div>
    </div>`;
    return;
  }

  body.innerHTML = myVids.map((v, idx) => `
    <article class="mv-card" role="button" tabindex="0" aria-label="Play ${_h(v.title || 'video')}" onclick="event.stopPropagation(); openMyVideoPlayer(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openMyVideoPlayer(${idx})}">
      <button class="mv-more-btn" aria-label="Video actions" title="Video actions" onclick="event.stopPropagation(); _psOpenMyVideoActions('${_h(String(v.id))}')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
      </button>
      ${v.thumbnail
        ? `<img class="mv-thumb" src="${_h(v.thumbnail)}" alt="" loading="lazy" decoding="async"
            onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
           <div class="mv-thumb-ph" style="display:none;">⚽</div>`
        : `<div class="mv-thumb-ph">⚽</div>`}
      <div class="mv-info">
        <div class="mv-vtitle">${_h(v.title)}</div>
        <div class="mv-meta"><span>${_h(v.date || '')}</span><span>♥ ${formatCount(psLikeCount(v))}</span><span>◌ ${formatCount(_psVideoCommentCount(v))}</span></div>
      </div>
    </article>`).join('');
}

window._psLoadMoreMyVideos = async function() {
  if (_mvPagePromise) return _mvPagePromise;
  const fsApi = window._psFs, db = window._psDb;
  const uid = window._psAuth?.currentUser?.uid || '';
  if (!fsApi || !db || !uid || uid !== _mvPageUid || !_mvHasMorePages || !_mvPageCursor) {
    return { items: [], hasMore: false };
  }
  const { collection, query, where, orderBy, limit, startAfter, getDocs } = fsApi;
  _mvPagePromise = (async () => {
    const snap = await getDocs(query(collection(db, 'posts'), where('userId', '==', uid), orderBy('createdAt', 'desc'), startAfter(_mvPageCursor), limit(_MV_PAGE_SIZE)));
    const docs = snap.docs || [];
    if (docs.length) _mvPageCursor = docs[docs.length - 1];
    if (docs.length < _MV_PAGE_SIZE) _mvHasMorePages = false;
    const existing = new Set((window._mvCurrentList || []).map(v => String(v.id)));
    const added = docs.map(_psPostDocToVideo).filter(v => v.mediaType !== 'image' && v.isImage !== true && !existing.has(String(v.id)));
    window._mvCurrentList = [...(window._mvCurrentList || []), ...added];
    if (!window._hlVideoMap) window._hlVideoMap = {};
    added.forEach(v => { window._hlVideoMap[String(v.id)] = v; });
    _psMyPostCount += docs.length;
    updateProfileStats();
    return { items: added, hasMore: _mvHasMorePages };
  })();
  try { return await _mvPagePromise; }
  finally { _mvPagePromise = null; }
};

function _psVideoCommentCount(v) {
  const m = appState.videoMetrics[String(v.id)] || {};
  return Number(m.comments || 0) + Number(m.commentCount || 0) || Number(v.comments || 0);
}

async function _psLoadVideoMetrics(videoId) {
  const id = String(videoId);
  if (appState.videoMetrics[id]) return appState.videoMetrics[id];
  const { db, doc, getDoc } = window._psFs || {};
  if (!db || !doc || !getDoc) return {};
  try {
    const snap = await getDoc(doc(db, 'videoMetrics', id));
    appState.videoMetrics[id] = snap.exists() ? { id, ...snap.data() } : { id, likes: [] };
    return appState.videoMetrics[id];
  } catch (e) {
    console.warn('[My Videos] metrics load failed:', e);
    return {};
  }
}

async function _psOpenMyVideoActions(videoId) {
  const v = (window._mvCurrentList || []).find(x => String(x.id) === String(videoId)) || _psVideoById(videoId);
  if (!v) return;
  const metrics = await _psLoadVideoMetrics(videoId);
  const likes = Array.isArray(metrics.likes) ? metrics.likes.length : Number(metrics.likeCount || 0);
  const comments = Number(metrics.comments || 0) + Number(metrics.commentCount || 0) || Number(v.comments || 0);
  const saved = savedHighlights.has(String(videoId));
  _psOpenSheet([
    { icon: '♥', label: 'Liked by', hint: `${formatCount(likes)} ${likes === 1 ? 'person' : 'people'}`, action: () => _psShowMyVideoLikers(videoId) },
    { icon: '◌', label: 'Comments', hint: formatCount(comments), action: () => _psOpenMyVideoComments(videoId) },
    { icon: '🔖', label: saved ? 'Remove from saved' : 'Add to saved', action: () => toggleSaveVideo(String(videoId)) },
    { divider: true },
    { icon: '•••', label: 'More video options', action: () => _ffOpenMore(String(videoId)) }
  ], 'VIDEO ACTIVITY & ACTIONS');
}

async function _psShowMyVideoLikers(videoId) {
  const metrics = await _psLoadVideoMetrics(videoId);
  const ids = Array.isArray(metrics.likes) ? metrics.likes : [];
  if (!ids.length) {
    _psOpenSheet([{ icon: '♥', label: 'No likes yet' }], 'LIKED BY');
    return;
  }
  const { db, doc, getDoc } = window._psFs || {};
  const people = await Promise.all(ids.map(async uid => {
    let profile = {};
    if (db && doc && getDoc) {
      try { const snap = await getDoc(doc(db, 'userProfiles', uid)); if (snap.exists()) profile = snap.data(); } catch (e) {}
    }
    return { uid, name: profile.name || profile.displayName || profile.handle || _psWho(uid, 'PitchSide fan') };
  }));
  _psOpenSheet(people.map(p => ({ icon: '👤', label: p.name, action: () => _ffOpenProfile(p.uid, p.name) })), `LIKED BY ${formatCount(ids.length)}`);
}

function _psOpenMyVideoComments(videoId) {
  const idx = (window._mvCurrentList || []).findIndex(v => String(v.id) === String(videoId));
  if (idx < 0) return;
  openMyVideoPlayer(idx);
  setTimeout(() => { if (typeof openComments === 'function') openComments(); }, 350);
}

function openMyVideoPlayer(idx) {
  var list = window._mvCurrentList || [];
  var v = list[idx];
  if (!v) {
    console.warn('Video not found at index:', idx);
    return;
  }

  // Make sure video is in VIDEOS array
  var videoExists = false;
  for (var i = 0; i < VIDEOS.length; i++) {
    if (String(VIDEOS[i].id) === String(v.id)) {
      videoExists = true;
      break;
    }
  }
  if (!videoExists) {
    VIDEOS.unshift(v);
  }

  // Update video map so it's clickable
  if (!window._hlVideoMap) window._hlVideoMap = {};
  window._hlVideoMap[String(v.id)] = v;

  // Get the modal element
  var modal = document.getElementById('my-videos-overlay');
  
  // Close modal first
  if (modal) {
    modal.classList.remove('open');
  }
  
  // Then open player after a tiny delay (prevents race condition)
  setTimeout(function() {
    openHlPlayerById(String(v.id));
  }, 50);
}

window.openMyVideos       = openMyVideos;
window.closeMyVideos      = closeMyVideos;
window.openMyVideoPlayer  = openMyVideoPlayer;



let _currentNewsUrl = '';

function openNewsReader(n) {
  _currentNewsUrl = n.url || '';
  document.getElementById('nr-hdr-title').textContent = n.source || 'Article';

  // XSS-SAFE: news data from API — use textContent for all text fields
  const nrBody = document.getElementById('nr-body');
  nrBody.innerHTML = '';

  if (n.imageUrl && n.imageUrl.length > 10) {
    const img = document.createElement('img');
    img.className = 'nr-img';
    img.src = n.imageUrl;
    img.onerror = () => { img.style.display = 'none'; };
    nrBody.appendChild(img);
  }

  const catDiv = document.createElement('div');
  catDiv.className = 'nr-category';
  catDiv.textContent = (n.emoji || '⚽') + ' ' + (n.category || 'Football');
  nrBody.appendChild(catDiv);

  const titleDiv = document.createElement('div');
  titleDiv.className = 'nr-title';
  titleDiv.textContent = n.title;
  nrBody.appendChild(titleDiv);

  const metaDiv = document.createElement('div');
  metaDiv.className = 'nr-meta';
  const srcSpan = document.createElement('span');
  srcSpan.textContent = '📰 ' + (n.source || 'Football News');
  const timeSpan = document.createElement('span');
  timeSpan.textContent = '⏱ ' + (n.timeAgo || '');
  metaDiv.appendChild(srcSpan);
  metaDiv.appendChild(timeSpan);
  nrBody.appendChild(metaDiv);

  const descDiv = document.createElement('div');
  descDiv.className = 'nr-desc';
  descDiv.textContent = n.desc || 'Tap below to read the full article.';
  nrBody.appendChild(descDiv);

  if (n.url) {
    const btn = document.createElement('button');
    btn.className = 'nr-read-more';
    btn.textContent = '🔗 Read Full Article on ' + (n.source || 'Source');
    btn.onclick = openNewsExternal;
    nrBody.appendChild(btn);
  }

  document.getElementById('news-reader-overlay').classList.add('open');
}

function closeNewsReader() {
  document.getElementById('news-reader-overlay').classList.remove('open');
}

function openNewsExternal() {
  if (_currentNewsUrl) window.open(_currentNewsUrl, '_blank');
}

// Initial page load check
if (typeof currentPage !== 'undefined' && currentPage === 'explore') {
  initExplore();
}


/* ═══════════════════════════════════════════
   ABOUT THE DEVELOPER
═══════════════════════════════════════════ */
function openAboutDeveloper() {
  const overlay = document.getElementById('about-developer-overlay');
  overlay.classList.add('open');
  // Reset to Meet tab
  switchAboutTab('meet');
}

function closeAboutDeveloper() {
  const overlay = document.getElementById('about-developer-overlay');
  overlay.classList.remove('open');
}

function switchAboutTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.ad-tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.ad-tab').forEach(t => t.classList.remove('active'));
  
  // Show selected tab
  const tabContent = document.getElementById('about-' + tabName);
  if (tabContent) {
    tabContent.classList.add('active');
  }
  
  // Mark tab button as active
  event.target.classList.add('active');
}

function openSupportOption(type) {
  const modal = document.getElementById('support-modal');
  const title = document.getElementById('support-modal-title');
  const textarea = document.getElementById('support-message');
  
  const titles = {
    'bug': '🐛 Report a Bug',
    'feature': '✨ Feature Request',
    'feedback': '💬 Send Feedback',
    'email': '📧 Email Support'
  };
  
  title.textContent = titles[type] || 'Support';
  textarea.value = '';
  textarea.placeholder = type === 'bug' 
    ? 'Describe the issue you encountered...' 
    : type === 'feature'
    ? 'Tell us what feature you\'d like to see...'
    : 'Share your thoughts with us...';
  
  modal.style.display = 'flex';
  setTimeout(() => textarea.focus(), 300);
}

function closeSupportModal() {
  document.getElementById('support-modal').style.display = 'none';
}

function submitSupport() {
  const message = document.getElementById('support-message').value.trim();
  if (!message) {
    showToast('Please write something first');
    return;
  }
  
  // Create mailto link with the message
  const subject = encodeURIComponent('Pitchside Support');
  const body = encodeURIComponent(message + '\n\n---\nSent from Pitchside App');
  const mailtoLink = `mailto:pitchside145@gmail.com?subject=${subject}&body=${body}`;
  
  // Open email client
  window.location.href = mailtoLink;
  
  // Close modal and show toast
  setTimeout(() => {
    closeSupportModal();
    showToast('Opening email client...');
  }, 100);
}

function copyToClipboard(text, message) {
  navigator.clipboard.writeText(text).then(() => {
    showToast(message || 'Copied to clipboard!');
  }).catch(() => {
    showToast('Failed to copy');
  });
}

// Character counter for support textarea
document.addEventListener('DOMContentLoaded', () => {
  const textarea = document.getElementById('support-message');
  if (textarea) {
    textarea.addEventListener('input', function() {
      const charCount = document.getElementById('char-count');
      if (charCount) {
        charCount.textContent = this.value.length + '/500';
      }
    });
  }
});

// Close support modal when clicking outside
document.addEventListener('click', function(event) {
  const modal = document.getElementById('support-modal');
  if (event.target === modal) {
    closeSupportModal();
  }
});

function pcSelectType(type) {
  window._hlIsPlayerPost = (type === 'player');
  const fanBtn    = document.getElementById('pc-type-fan');
  const playerBtn = document.getElementById('pc-type-player');
  if (type === 'fan') {
    fanBtn.style.border       = '2px solid #10b981';
    fanBtn.style.background   = 'rgba(16,185,129,0.15)';
    playerBtn.style.border    = '2px solid rgba(255,255,255,0.1)';
    playerBtn.style.background= 'rgba(255,255,255,0.04)';
  } else {
    playerBtn.style.border    = '2px solid #fbbf24';
    playerBtn.style.background= 'rgba(251,191,36,0.15)';
    fanBtn.style.border       = '2px solid rgba(255,255,255,0.1)';
    fanBtn.style.background   = 'rgba(255,255,255,0.04)';
  }
  const banner = document.getElementById('pc-limit-banner');
  if (banner) {
    banner.textContent = type === 'fan'
      ? '👥 Fan Clip — Max 60 seconds'
      : '⭐ Player BTS — Max 2 minutes';
  }
  document.getElementById('pc-file-picker').style.display = 'block';
}
window.pcSelectType = pcSelectType;

/* ═══════════════════════════════════════════
   SETTINGS & PRIVACY — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// openSettingsMenu/closeSettingsMenu are called from STATIC onclick
// attributes throughout index.html (every settings row, and the back
// button) — must exist synchronously from page load, same permanent-stub
// reasoning as match-detail.js and pitchside-ai.js. downloadMyData/
// togglePrivateAccount/updateSetting are only reached via onclick/
// onchange strings this module's own openSettingsMenu generates, so
// settings.js assigns those directly to window once it loads (no stub
// needed for those three).
let _settingsModulePromise = null;
function _loadSettingsModule() {
  if (!_settingsModulePromise) {
    _settingsModulePromise = import('./settings.js');
  }
  return _settingsModulePromise;
}
window.openSettingsMenu = function (...args) {
  return _loadSettingsModule().then(mod => mod.openSettingsMenu(...args));
};
window.closeSettingsMenu = function (...args) {
  return _loadSettingsModule().then(mod => mod.closeSettingsMenu(...args));
};

// ═══════════════════════════════════════════════════════════════
// END OF SETTINGS & PRIVACY FUNCTIONALITY
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// 💎 PREMIUM FEATURES SYSTEM — Added without breaking existing code
// ═══════════════════════════════════════════════════════════════

/* ──────────────────────────────────────────────────────────────
   1️⃣ ENGAGEMENT METRICS SYSTEM
   Tracks & displays likes, views, comments for premium feel
   ────────────────────────────────────────────────────────────── */

let videoMetrics = {}; // { videoId: { likes: [], views: 0, comments: 0, shares: 0 } }

async function getVideoMetrics(videoId) {
  if (!videoMetrics[videoId]) {
    videoMetrics[videoId] = { 
      likes: [], 
      views: 0, 
      comments: 0, 
      shares: 0,
      lastUpdated: new Date()
    };
  }
  return videoMetrics[videoId];
}

async function incrementVideoViews(videoId) {
  const metrics = await getVideoMetrics(videoId);
  metrics.views = (metrics.views || 0) + 1;
  metrics.lastUpdated = new Date();
}

function formatMetricCount(count) {
  if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
  if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
  return count.toString();
}

function displayEngagementMetrics(videoId) {
  const metrics = videoMetrics[videoId];
  if (!metrics) return '';
  
  return `
    <div style="display:flex;gap:12px;margin-top:8px;font-size:12px;color:var(--text2);">
      <span>👁️ ${formatMetricCount(metrics.views)}</span>
      <span>❤️ ${formatMetricCount(metrics.likes?.length || 0)}</span>
      <span>💬 ${formatMetricCount(metrics.comments || 0)}</span>
    </div>
  `;
}

/* ──────────────────────────────────────────────────────────────
   2️⃣ USER PROFILES & CREATOR SYSTEM
   Enhanced creator info with badges, follower counts, verification
   ────────────────────────────────────────────────────────────── */

let creatorProfiles = {}; // { userId: { name, avatar, followers, verified, bio, badge } }

function getCreatorProfile(userId) {
  if (!creatorProfiles[userId]) {
    creatorProfiles[userId] = {
      name: 'Creator',
      avatar: 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="36" height="36"%3E%3Crect width="36" height="36" fill="%231a1a2e"/%3E%3Ctext x="50%25" y="50%25" font-size="18" text-anchor="middle" dominant-baseline="middle" fill="%23ffffff"%3E%F0%9F%91%A4%3C/text%3E%3C/svg%3E',
      followers: Math.floor(Math.random() * 10000),
      verified: Math.random() > 0.7,
      badge: ['⭐ Pro', '🔥 Hot', '💎 Premium'][Math.floor(Math.random() * 3)],
      bio: 'Football enthusiast'
    };
  }
  return creatorProfiles[userId];
}

function renderCreatorBadge(userId) {
  const profile = getCreatorProfile(userId);
  if (!profile.verified && !profile.badge) return '';
  
  return `
    <div style="display:flex;gap:4px;align-items:center;margin-left:auto;">
      ${profile.verified ? '<span style="color:var(--green);font-size:12px;">✓</span>' : ''}
      ${profile.badge ? `<span style="background:rgba(16,185,129,0.2);color:var(--green);padding:2px 6px;border-radius:4px;font-size:10px;font-weight:600;">${profile.badge}</span>` : ''}
    </div>
  `;
}

/* ──────────────────────────────────────────────────────────────
   3️⃣ ENHANCED SHARE SYSTEM
   Deep links, social intent, copy link functionality
   ────────────────────────────────────────────────────────────── */



function showShareMenu(videoId) {
  const menu = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:flex-end;" onclick="this.remove()">
      <div style="width:100%;background:var(--bg);border-radius:20px 20px 0 0;padding:16px;display:flex;flex-direction:column;gap:8px;" onclick="event.stopPropagation()">
        <div style="text-align:center;font-weight:600;color:var(--text);margin-bottom:8px;">Share Video</div>
        <button onclick="shareVideo('${videoId}','whatsapp')" style="padding:12px;background:rgba(16,185,129,0.1);border:none;border-radius:10px;color:var(--green);cursor:pointer;font-weight:500;">📱 WhatsApp</button>
        <button onclick="shareVideo('${videoId}','twitter')" style="padding:12px;background:rgba(59,130,246,0.1);border:none;border-radius:10px;color:#3b82f6;cursor:pointer;font-weight:500;">𝕏 Twitter</button>
        <button onclick="shareVideo('${videoId}','facebook')" style="padding:12px;background:rgba(59,89,152,0.1);border:none;border-radius:10px;color:#3b5998;cursor:pointer;font-weight:500;">f Facebook</button>
        <button onclick="shareVideo('${videoId}','telegram')" style="padding:12px;background:rgba(0,136,204,0.1);border:none;border-radius:10px;color:#0088cc;cursor:pointer;font-weight:500;">📨 Telegram</button>
        <button onclick="shareVideo('${videoId}','copy')" style="padding:12px;background:rgba(16,185,129,0.2);border:none;border-radius:10px;color:var(--green);cursor:pointer;font-weight:600;">🔗 Copy Link</button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', menu);
}

/* ──────────────────────────────────────────────────────────────
   4️⃣ NOTIFICATIONS SYSTEM
   User notifications for likes, comments, follows
   ────────────────────────────────────────────────────────────── */

let userNotifications = [];

function addNotification(type, message, icon = '🔔') {
  userNotifications.push({
    id: Date.now(),
    type,
    message,
    icon,
    timestamp: new Date(),
    read: false
  });
}

function showNotificationBadge() {
  const unread = userNotifications.filter(n => !n.read).length;
  if (unread > 0) {
    const badge = document.querySelector('.notification-badge');
    if (badge) badge.textContent = unread;
  }
}

/* ──────────────────────────────────────────────────────────────
   5️⃣ COLLECTIONS & FAVORITES SYSTEM
   Create playlists, save videos to collections
   ────────────────────────────────────────────────────────────── */

let userCollections = {
  favorites: { name: '❤️ Favorites', videos: [] },
  watchlist: { name: '📋 Watch Later', videos: [] },
  custom: []
};

function addToCollection(videoId, collectionName = 'favorites') {
  if (userCollections[collectionName] && !userCollections[collectionName].videos.includes(videoId)) {
    userCollections[collectionName].videos.push(videoId);
    showToast(`✓ Added to ${userCollections[collectionName].name}`);
  }
}

function removeFromCollection(videoId, collectionName = 'favorites') {
  if (userCollections[collectionName]) {
    userCollections[collectionName].videos = userCollections[collectionName].videos.filter(id => id !== videoId);
  }
}

function isInCollection(videoId, collectionName = 'favorites') {
  return userCollections[collectionName]?.videos?.includes(videoId) || false;
}

/* ──────────────────────────────────────────────────────────────
   6️⃣ FOLLOW & SOCIAL SYSTEM
   Follow creators, see their content, get notifications
   ────────────────────────────────────────────────────────────── */

let userFollowing = new Set(); // Stores user IDs you follow
let userFollowers = new Set(); // Stores users following you




/* ──────────────────────────────────────────────────────────────
   7️⃣ TRENDING VIDEOS SYSTEM
   Show trending videos based on engagement
   ────────────────────────────────────────────────────────────── */


function renderTrendingSection() {
  const trending = getTrendingVideos(5);
  if (trending.length === 0) return '';
  
  return `
    <div style="padding:12px;margin-top:12px;">
      <div style="font-size:13px;font-weight:600;color:var(--text);margin-bottom:8px;">🔥 Trending Now</div>
      <div style="display:flex;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;">
        ${trending.map(v => `
          <div onclick="openHlPlayerById('${v.id}')" style="cursor:pointer;flex-shrink:0;width:100px;border-radius:8px;overflow:hidden;background:var(--bg2);">
            <img src="${_h(v.thumbnail)}" style="width:100%;height:60px;object-fit:cover;">
            <div style="padding:6px;font-size:10px;color:var(--text2);line-height:1.2;">${_h((v.title||"").substring(0,20))}...</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/* ──────────────────────────────────────────────────────────────
   8️⃣ ENHANCED COMMENT SYSTEM
   Comment likes, replies, @mentions
   ────────────────────────────────────────────────────────────── */

let commentSystem = {
  comments: {},
  likedComments: new Set()
};

function likeComment(commentId) {
  if (commentSystem.likedComments.has(commentId)) {
    commentSystem.likedComments.delete(commentId);
  } else {
    commentSystem.likedComments.add(commentId);
  }
}

function isCommentLiked(commentId) {
  return commentSystem.likedComments.has(commentId);
}

/* ──────────────────────────────────────────────────────────────
   9️⃣ QUALITY SELECTOR
   Users can select video quality preference
   ────────────────────────────────────────────────────────────── */

let videoQualityPreference = 'auto'; // 'auto', '1080p', '720p', '480p', '360p'

function setVideoQuality(quality) {
  videoQualityPreference = quality;
  localStorage.setItem('videoQuality', quality);
  showToast(`✓ Quality set to ${quality}`);
}

function getVideoQuality() {
  return localStorage.getItem('videoQuality') || 'auto';
}

function applyQualityToUrl(url) {
  const quality = getVideoQuality();
  if (quality === 'auto' || !url) return url;
  
  // Add quality parameter to supported URLs
  if (url.includes('cloudinary')) {
    const qualityMap = { '1080p': 'h_1080', '720p': 'h_720', '480p': 'h_480', '360p': 'h_360' };
    return url.includes('?') ? url + `&${qualityMap[quality]}` : url + `?${qualityMap[quality]}`;
  }
  return url;
}

/* ──────────────────────────────────────────────────────────────
   🔟 ANALYTICS & INSIGHTS
   Track user engagement, show insights
   ────────────────────────────────────────────────────────────── */

let userAnalytics = {
  watchedVideos: [],
  likedCount: 0,
  commentedCount: 0,
  sharedCount: 0,
  watchTime: 0
};

function trackVideoWatch(videoId, duration) {
  userAnalytics.watchedVideos.push({ videoId, timestamp: new Date(), duration });
  userAnalytics.watchTime += duration;
}

function getAnalyticsInsights() {
  return {
    videosWatched: userAnalytics.watchedVideos.length,
    totalWatchTime: (userAnalytics.watchTime / 60).toFixed(1) + ' min',
    favoriteLeague: userAnalytics.watchedVideos[0]?.videoId // simplified
  };
}

/* ──────────────────────────────────────────────────────────────
   1️⃣1️⃣ SEARCH ENHANCEMENTS
   Better filtering, advanced search, filters
   ────────────────────────────────────────────────────────────── */

let advancedSearchFilters = {
  league: null,
  team: null,
  player: null,
  dateRange: null,
  engagement: 'all' // 'trending', 'popular', 'new'
};

function applyAdvancedSearch(videos) {
  let filtered = videos;
  
  if (advancedSearchFilters.engagement === 'trending') {
    filtered = getTrendingVideos();
  } else if (advancedSearchFilters.engagement === 'popular') {
    filtered = filtered.sort((a, b) => {
      const metricsA = videoMetrics[a.id] || { likes: [] };
      const metricsB = videoMetrics[b.id] || { likes: [] };
      return metricsB.likes.length - metricsA.likes.length;
    });
  } else if (advancedSearchFilters.engagement === 'new') {
    filtered = filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  
  return filtered;
}


function showPremiumGradient(element) {
  element.style.background = 'linear-gradient(135deg, var(--green), #00d4ff)';
  element.style.background.clip = 'text';
}

// ═══════════════════════════════════════════════════════════════
// END OF PREMIUM FEATURES SYSTEM
// ═══════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════════════════
   🌟 PITCHSIDE PREMIUM FEATURES SYSTEM
   All-in-one premium enhancements
   ═══════════════════════════════════════════════════════════════ */

// ════════════════════════════════════════════════════════════════
// 1️⃣ ENHANCED ENGAGEMENT METRICS SYSTEM
// ════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════════════════
   🔥 UNIFIED FIREBASE INTEGRATION
   All app data in Firebase - Real-time, persistent, synchronized
   ═══════════════════════════════════════════════════════════════ */

// Global app state (synced from Firebase)
window.appState = {
  currentUser: null,
  userProfile: null,
  notifications: [],
  settings: null,
  userCollections: null,
  following: [],
  followers: [],
  blockedUsers: [],
  videoMetrics: {},
  unsubscribers: []
};

// ════════════════════════════════════════════════════════════════
// STEP 1: INITIALIZE FIREBASE LISTENERS
// ════════════════════════════════════════════════════════════════

function initializeUnifiedFirebase() {
  const fsApi = window._psFs;
  const db = window._psDb;
  const auth = window._psAuth;
  
  if (!fsApi || !db || !auth) {
    console.warn('⚠️ Firebase not ready yet, retrying...');
    setTimeout(initializeUnifiedFirebase, 1000);
    return;
  }

  console.log('🔥 Initializing Unified Firebase Integration...');

  // Listen to auth state changes
  auth.onAuthStateChanged(user => {
    appState.currentUser = user;
    
    if (user) {
      // Load user's unified profile
      loadUserProfile(user.uid);
      // Load user's settings
      loadUserSettings(user.uid);
      // Load user's notifications
      loadUserNotifications(user.uid);
      // Load user's collections
      loadUserCollections(user.uid);
      // Load user's following/followers
      loadUserSocialGraph(user.uid);
      // Load who this user has blocked
      loadUserBlocks(user.uid);
    }
  });
}

// ════════════════════════════════════════════════════════════════
// STEP 2: USER PROFILE - UNIFIED DATA
// ════════════════════════════════════════════════════════════════

async function loadUserProfile(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, getDoc, onSnapshot } = fsApi;

  // Listen to real-time changes
  const unsubscribe = onSnapshot(
    doc(db, 'userProfiles', userId),
    snapshot => {
      if (snapshot.exists()) {
        appState.userProfile = {
          id: userId,
          ...snapshot.data()
        };
        console.log('👤 User profile updated:', appState.userProfile.name);
        
        // Update UI everywhere
        updateAllUIWithUserProfile();
      }
    },
    error => console.error('Error loading profile:', error)
  );

  appState.unsubscribers.push(unsubscribe);
}

async function updateUserProfile(userId, updates) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, updateDoc } = fsApi;

  try {
    await updateDoc(doc(db, 'userProfiles', userId), {
      ...updates,
      updatedAt: new Date()
    });
    console.log('✅ Profile updated:', updates);
  } catch (error) {
    console.error('Error updating profile:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 3: SETTINGS - UNIFIED PREFERENCES
// ════════════════════════════════════════════════════════════════

async function loadUserSettings(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, getDoc, onSnapshot, setDoc } = fsApi;

  // Listen to real-time settings changes
  const unsubscribe = onSnapshot(
    doc(db, 'userSettings', userId),
    async snapshot => {
      if (snapshot.exists()) {
        appState.settings = {
          id: userId,
          ...snapshot.data()
        };
      } else {
        // Create default settings if doesn't exist
        const defaultSettings = {
          privacy: 'public',
          notificationsEnabled: true,
          emailNotifications: false,
          pushNotifications: true,
          commentNotifications: true,
          likeNotifications: true,
          followNotifications: true,
          shareNotifications: true,
          videoQuality: 'auto',
          theme: 'dark',
          language: 'en',
          blockedUsers: [],
          mutedUsers: [],
          createdAt: new Date()
        };
        
        await setDoc(doc(db, 'userSettings', userId), defaultSettings);
        appState.settings = { id: userId, ...defaultSettings };
      }

      console.log('⚙️ Settings loaded:', appState.settings);
      
      // Update UI - applies settings everywhere
      applySettingsToApp();
    },
    error => console.error('Error loading settings:', error)
  );

  appState.unsubscribers.push(unsubscribe);
}

async function updateSettings(userId, settingKey, value) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, updateDoc } = fsApi;

  try {
    await updateDoc(doc(db, 'userSettings', userId), {
      [settingKey]: value,
      updatedAt: new Date()
    });
    console.log(`✅ Setting updated: ${settingKey} = ${value}`);
  } catch (error) {
    console.error('Error updating setting:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 4: NOTIFICATIONS - REAL-TIME + PREFERENCES INTEGRATED
// ════════════════════════════════════════════════════════════════

async function loadUserNotifications(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, query, where, orderBy, limit, onSnapshot } = fsApi;

  // Listen to real-time notifications
  const q = query(
    collection(db, 'notifications'),
    where('toUserId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const unsubscribe = onSnapshot(
    q,
    snapshot => {
      appState.notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date()
      }));

      console.log('🔔 Notifications updated:', appState.notifications.length);
      
      // Update notification UI everywhere
      updateNotificationUI();
    },
    error => console.error('Error loading notifications:', error)
  );

  appState.unsubscribers.push(unsubscribe);
}

async function createNotification(toUserId, type, fromUserId, videoId, message) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, addDoc } = fsApi;

  try {
    // Check user settings before creating notification
    const userSettings = appState.settings;
    const notificationKey = type + 'Notifications';
    
    if (userSettings && userSettings[notificationKey] === false) {
      console.log('🔕 Notification disabled:', type);
      return;
    }

    if (!toUserId || toUserId === fromUserId) return; // never notify yourself

    const notification = {
      toUserId,
      type, // 'like', 'comment', 'follow', 'share'
      fromUserId,
      videoId: videoId || null,
      message,
      read: false,
      createdAt: fsApi.serverTimestamp(),
      timestamp: new Date()
    };

    if (type === 'like' || type === 'follow') {
      // One notification per (person, thing): like/unlike spam can't flood the owner.
      const nid = (type + '_' + fromUserId + '_' + (videoId || 'user') + '_' + toUserId).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 200);
      await fsApi.setDoc(fsApi.doc(db, 'notifications', nid), notification);
    } else {
      await addDoc(collection(db, 'notifications'), notification);
    }
    console.log('✅ Notification created:', message);
  } catch (error) {
    console.error('Error creating notification:', error);
  }
}

async function markNotificationAsRead(notificationId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, updateDoc } = fsApi;

  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 5: VIDEO METRICS - REAL-TIME ENGAGEMENT
// ════════════════════════════════════════════════════════════════

const _subscribedVideoMetrics = new Set();

async function loadVideoMetrics(videoId) {
  if (_subscribedVideoMetrics.has(videoId)) return; // already listening, don't stack another
  _subscribedVideoMetrics.add(videoId);

  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) { _subscribedVideoMetrics.delete(videoId); return; }

  const { collection, doc, onSnapshot } = fsApi;

  const unsubscribe = onSnapshot(
    doc(db, 'videoMetrics', videoId),
    snapshot => {
      if (snapshot.exists()) {
        appState.videoMetrics[videoId] = {
          id: videoId,
          ...snapshot.data()
        };
        console.log(`📊 Metrics updated for ${videoId}`);
        
        // Update UI for this video
        updateVideoMetricsUI(videoId);
      }
    }
  );

  appState.unsubscribers.push(unsubscribe);
}

async function likeVideo(videoId, userId) {
  if (!userId || userId === 'anon') { psRequireLogin('Sign in to like videos'); return; }
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) throw new Error('Firebase not ready yet — try again in a moment');

  const { doc, updateDoc, setDoc, arrayUnion, arrayRemove } = fsApi;

  const metricsRef = doc(db, 'videoMetrics', videoId);
  const metricsData = appState.videoMetrics[videoId];

  const isLiked = metricsData?.likes?.includes(userId);

  // updateDoc() throws if the document doesn't exist yet — and no
  // videoMetrics doc is ever created when a video is first posted.
  // setDoc(..., {merge:true}) creates it on first write and merges on
  // every write after, so likes actually persist instead of failing silently.
  //
  // No try/catch here on purpose — this used to swallow errors silently
  // (console.error only, nothing shown to the user), which is exactly what
  // was hiding a real Firestore failure behind a heart that still turned
  // red optimistically. Letting it throw means handleTTLike's catch block
  // can now show the real reason instead of nothing.
  if (isLiked) {
    await setDoc(metricsRef, { likes: arrayRemove(userId) }, { merge: true });
  } else {
    await setDoc(metricsRef, { likes: arrayUnion(userId) }, { merge: true });

    // Create notification for video owner
    const video = VIDEOS.find(v => v.id === videoId);
    if (video?.userId) {
      createNotification(video.userId, 'like', userId, videoId, `${appState.userProfile?.name || 'Someone'} liked your video`);
    }
  }
}

async function addVideoComment(videoId, userId, text) {
  if (!psRequireLogin('Sign in to comment')) return;
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, addDoc, setDoc, doc, increment } = fsApi;

  try {
    // Add comment to Firestore
    const commentRef = await addDoc(collection(db, 'videoComments'), {
      videoId,
      userId,
      userProfile: appState.userProfile,
      text,
      likes: [],
      createdAt: new Date()
    });

    // setDoc(...,{merge:true}) — not updateDoc — because updateDoc throws if
    // the videoMetrics doc doesn't exist yet (e.g. this is the video's very
    // first comment and nobody's liked it yet to create the doc first). That
    // was silently breaking comment counts AND the owner notification below,
    // since the throw skipped everything after it. Same fix already applied
    // to likeVideo() above.
    await setDoc(doc(db, 'videoMetrics', videoId), {
      commentCount: increment(1)
    }, { merge: true });

    // Notify video owner
    const video = VIDEOS.find(v => v.id === videoId);
    if (video?.userId) {
      createNotification(
        video.userId,
        'comment',
        userId,
        videoId,
        `${appState.userProfile?.name || 'Someone'} commented on your video`
      );
    }

    console.log('✅ Comment added');
  } catch (error) {
    console.error('Error adding comment:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 6: COLLECTIONS (FAVORITES, WATCHLIST) - UNIFIED
// ════════════════════════════════════════════════════════════════

async function loadUserCollections(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, getDoc, onSnapshot, setDoc } = fsApi;

  const unsubscribe = onSnapshot(
    doc(db, 'userCollections', userId),
    async snapshot => {
      if (snapshot.exists()) {
        appState.userCollections = {
          id: userId,
          ...snapshot.data()
        };
      } else {
        // Create default collections
        const defaultCollections = {
          favorites: [],
          watchlist: [],
          playlists: [],
          createdAt: new Date()
        };
        
        await setDoc(doc(db, 'userCollections', userId), defaultCollections);
        appState.userCollections = { id: userId, ...defaultCollections };
      }

      console.log('📚 Collections loaded');
      updateCollectionsUI();
    }
  );

  appState.unsubscribers.push(unsubscribe);
}

async function addToFavorites(userId, videoId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, updateDoc, arrayUnion, arrayRemove } = fsApi;

  try {
    const isFavorited = appState.userCollections?.favorites?.includes(videoId);

    if (isFavorited) {
      await updateDoc(doc(db, 'userCollections', userId), {
        favorites: arrayRemove(videoId)
      });
    } else {
      await updateDoc(doc(db, 'userCollections', userId), {
        favorites: arrayUnion(videoId)
      });
    }

    console.log('❤️ Favorite toggled');
  } catch (error) {
    console.error('Error toggling favorite:', error);
  }
}

async function addToWatchlist(userId, videoId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, updateDoc, arrayUnion, arrayRemove } = fsApi;

  try {
    const isWatched = appState.userCollections?.watchlist?.includes(videoId);

    if (isWatched) {
      await updateDoc(doc(db, 'userCollections', userId), {
        watchlist: arrayRemove(videoId)
      });
    } else {
      await updateDoc(doc(db, 'userCollections', userId), {
        watchlist: arrayUnion(videoId)
      });
    }

    console.log('📋 Watchlist toggled');
  } catch (error) {
    console.error('Error toggling watchlist:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 7: FOLLOW SYSTEM - REAL-TIME SOCIAL GRAPH
// ════════════════════════════════════════════════════════════════

async function loadUserSocialGraph(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;

  const { collection, doc, onSnapshot } = fsApi;

  // Load following
  const followingUnsub = onSnapshot(
    doc(db, 'userFollowing', userId),
    snapshot => {
      if (snapshot.exists()) {
        appState.following = snapshot.data().following || [];
      } else {
        appState.following = [];
      }
      console.log('👥 Social graph updated');
      updateFollowUI();
      if (window._activeExploreSource === 'following' || window._activeExploreSource === 'friends') _renderRelationshipFeed(window._activeExploreSource);
    }
  );
  appState.unsubscribers.push(followingUnsub);

  // Followers are derived: every userFollowing doc whose `following` list
  // contains me (doc id = that follower's uid). Nobody writes into another
  // person's doc, so this is the only rules-safe source of truth.
  const { query, where, limit } = fsApi;
  const followersUnsub = onSnapshot(
    query(collection(db, 'userFollowing'), where('following', 'array-contains', userId), limit(500)),
    snap => { appState.followers = snap.docs.map(d => d.id); updateFollowUI(); if (window._activeExploreSource === 'friends') _renderRelationshipFeed('friends'); },
    err => console.warn('[Follow] followers listener error:', err)
  );
  appState.unsubscribers.push(followersUnsub);
}

// ════════════════════════════════════════════════════════════════
// STEP 7.5: BLOCK SYSTEM — mirrors the follow system's live-listener
// pattern above. userBlocks/{userId} already has a Firestore rule
// deployed (read/write restricted to the doc owner); this was the
// listener that was missing to actually make use of it anywhere.
// ════════════════════════════════════════════════════════════════

async function loadUserBlocks(userId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  if (!fsApi || !db) return;

  const { doc, onSnapshot } = fsApi;

  const blocksUnsub = onSnapshot(
    doc(db, 'userBlocks', userId),
    snapshot => {
      appState.blockedUsers = snapshot.exists() ? (snapshot.data().blocked || []) : [];
    },
    err => console.warn('[Blocks] listener error:', err)
  );

  appState.unsubscribers.push(blocksUnsub);
}

/* ═══════════════════════════════════════════
   MODERATION — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// _showModerationSheet is called from two places outside this module
// (a comment's report button, and a user-list item's "⋯" button) —
// both reachable as soon as comments/user-lists render, potentially
// before this module has loaded — so it needs a permanent stub, same
// reasoning as match-detail.js/pitchside-ai.js/settings.js.
// _blockUser/_unblockUser/_reportContent/_modSheetShowReasons/
// _closeModerationSheet are only reached via onclick strings this
// module's own _showModerationSheet generates, so moderation.js assigns
// those directly to window once it loads (no stub needed for those).
let _moderationModulePromise = null;
function _loadModerationModule() {
  if (!_moderationModulePromise) {
    _moderationModulePromise = import('./moderation.js');
  }
  return _moderationModulePromise;
}
window._showModerationSheet = function (...args) {
  return _loadModerationModule().then(mod => mod._showModerationSheet(...args));
};

async function toggleFollowUser(currentUserId, targetUserId) {
  const fsApi = window._psFs;
  const db = window._psDb;
  
  if (!fsApi || !db) return;
  if (!_checkRateLimit('follow-' + targetUserId, 1500)) return;

  // setDoc(...,{merge:true}) instead of updateDoc everywhere below — same
  // fix as likeVideo/addVideoComment. This one mattered most: updateDoc
  // throws if a userFollowing/{uid} doc doesn't exist yet, which is true
  // for EVERY new user until their first follow succeeds — so follow was
  // silently failing for anyone who'd never followed or been followed before.
  const { collection, doc, setDoc, arrayUnion, arrayRemove } = fsApi;

  try {
    const isFollowing = appState.following?.includes(targetUserId);

    // Only ever write MY OWN following list (rules forbid writing into the
    // other person's doc; their follower count is derived by query).
    if (isFollowing) {
      await setDoc(doc(db, 'userFollowing', currentUserId), {
        following: arrayRemove(targetUserId)
      }, { merge: true });
    } else {
      await setDoc(doc(db, 'userFollowing', currentUserId), {
        following: arrayUnion(targetUserId)
      }, { merge: true });
      createNotification(
        targetUserId,
        'follow',
        currentUserId,
        null,
        `${appState.userProfile?.name || profileData.name || 'Someone'} started following you`
      );
    }

    if (!Array.isArray(appState.following)) appState.following = [];
    if (!Array.isArray(appState.following)) appState.following = []; appState.following = [];
    appState.following = isFollowing
      ? appState.following.filter(x => x !== targetUserId)
      : Array.from(new Set([...appState.following, targetUserId]));
    console.log('✅ Follow toggled');
    return !isFollowing;
  } catch (error) {
    console.error('Error toggling follow:', error);
    showToast('⚠️ Could not update follow — check your connection');
    return isFollowing; // unchanged
  }
}

// ════════════════════════════════════════════════════════════════
// STEP 8: UI UPDATE FUNCTIONS - UNIFIED ACROSS APP
// ════════════════════════════════════════════════════════════════

function updateAllUIWithUserProfile() {
  // Update all places that show user profile
  updateHeaderProfile();
  updateProfilePage();
  updateCommentAuthor();
  console.log('🎨 UI updated with user profile');
}

function applySettingsToApp() {
  // Apply theme
  if (appState.settings?.theme === 'light') {
    document.body.classList.add('light-theme');
  } else {
    document.body.classList.remove('light-theme');
  }

  // Apply language
  if (appState.settings?.language) {
    console.log('Language set to:', appState.settings.language);
  }

  // Apply quality
  if (appState.settings?.videoQuality) {
    console.log('Video quality set to:', appState.settings.videoQuality);
  }

  console.log('⚙️ Settings applied to app');
}

function updateNotificationUI() {
  // Update notification badge
  const unreadCount = appState.notifications?.filter(n => !n.read).length || 0;
  const badge = document.querySelector('.notification-badge');
  if (badge) {
    badge.textContent = unreadCount > 0 ? unreadCount : '';
    badge.style.display = unreadCount > 0 ? 'flex' : 'none';
  }

  // Update notification panel
  const panel = document.querySelector('#notifications-panel');
  if (panel) {
    const list = document.querySelector('#notifications-list');
    if (list) {
      list.innerHTML = appState.notifications
        .slice(0, 20)
        .map(n => `
          <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markNotificationAsRead('${_esc(n.id)}')">
            <div style="font-weight: 600; color: var(--text);">${_h(n.message)}</div>
            <div style="font-size: 11px; color: var(--text2);">${formatTime(n.createdAt)}</div>
          </div>
        `).join('');
    }
  }

  console.log('🔔 Notification UI updated');
}

function updateVideoMetricsUI(videoId) {
  const metrics = appState.videoMetrics[videoId];
  if (!metrics) return;

  // querySelectorAll (not querySelector) so this also reaches every
  // duplicate of a video shown by the fan feed's infinite loop.
  const videoCards = document.querySelectorAll(`[data-video-id="${videoId}"]`);
  videoCards.forEach(videoCard => {
    // Update like count
    const likeBtn = videoCard.querySelector('.like-count');
    if (likeBtn) likeBtn.textContent = metrics.likes?.length || 0;

    // Update comment count — submitComment() writes to "comments", while an
    // older code path writes "commentCount"; read both so whichever one
    // actually has data still shows up correctly.
    const commentBtn = videoCard.querySelector('.comment-count');
    if (commentBtn) commentBtn.textContent = (metrics.comments || 0) + (metrics.commentCount || 0);

    // Update view count
    const viewBtn = videoCard.querySelector('.view-count');
    if (viewBtn) viewBtn.textContent = metrics.views || 0;

    // Fan feed heart fill state (red once liked by the current user)
    const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
    const heartSvg = videoCard.querySelector('.ff-rail-btn svg');
    if (heartSvg && myUid) {
      heartSvg.setAttribute('fill', metrics.likes?.includes(myUid) ? '#1E9E56' : '#9CA79E');
    }
  });

  // The openHlPlayer video-watch overlay uses id-based elements
  // (like-count-{id}, like-btn-{id}), not the [data-video-id] class
  // convention above — updated separately here so it also stays correct.
  const myUid2 = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  const overlayCountEl = document.getElementById('like-count-' + videoId);
  if (overlayCountEl) overlayCountEl.textContent = formatCount ? formatCount(metrics.likes?.length || 0) : (metrics.likes?.length || 0);
  const overlayBtn = document.getElementById('like-btn-' + videoId);
  if (overlayBtn) {
    const liked = myUid2 ? !!metrics.likes?.includes(myUid2) : false;
    overlayBtn.classList.toggle('active', liked);
    const svg = overlayBtn.querySelector('svg');
    if (svg) {
      svg.setAttribute('fill', liked ? '#ff3b5c' : 'none');
      svg.setAttribute('stroke', liked ? '#ff3b5c' : 'white');
    }
  }
}

function updateCollectionsUI() {
  const favoritesCount = appState.userCollections?.favorites?.length || 0;
  const watchlistCount = appState.userCollections?.watchlist?.length || 0;

  const favBtn = document.querySelector('[data-collection="favorites"]');
  if (favBtn) favBtn.textContent = `❤️ Favorites (${favoritesCount})`;

  const watchBtn = document.querySelector('[data-collection="watchlist"]');
  if (watchBtn) watchBtn.textContent = `📋 Watchlist (${watchlistCount})`;

  console.log('📚 Collections UI updated');
}

function updateFollowUI() {
  const followingCount = appState.following?.length || 0;
  const followersCount = appState.followers?.length || 0;

  const profileStats = document.querySelector('[data-stat="following"]');
  if (profileStats) profileStats.textContent = followingCount;

  const followerStats = document.querySelector('[data-stat="followers"]');
  if (followerStats) followerStats.textContent = followersCount;

  console.log('👥 Follow UI updated');
  try { if (typeof _ffSyncFollowBadges === 'function') _ffSyncFollowBadges(); } catch (e) {}
}

function updateHeaderProfile() {
  const header = document.querySelector('.profile-header');
  if (header && appState.userProfile) {
    header.innerHTML = `
      <div>${appState.userProfile.avatar || '👤'}</div>
      <div>${appState.userProfile.name}</div>
    `;
  }
}

function updateProfilePage() {
  if (!appState.userProfile) return;

  const profileName = document.querySelector('[data-field="name"]');
  if (profileName) profileName.textContent = appState.userProfile.name;

  const profileBio = document.querySelector('[data-field="bio"]');
  if (profileBio) profileBio.textContent = appState.userProfile.bio || '';

  const profileFollowers = document.querySelector('[data-field="followers"]');
  if (profileFollowers) profileFollowers.textContent = appState.following?.length || 0;
}

function updateCommentAuthor() {
  if (!appState.userProfile) return;
  
  const nameInput = document.querySelector('[data-author-name]');
  if (nameInput) nameInput.value = appState.userProfile.name;
}

// ════════════════════════════════════════════════════════════════
// STEP 9: HELPER FUNCTIONS
// ════════════════════════════════════════════════════════════════

function formatTime(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diff = now - d;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  return Math.floor(diff / 86400000) + 'd ago';
}

function getUnreadNotificationsCount() {
  return appState.notifications?.filter(n => !n.read).length || 0;
}

function getTrendingVideos(limit = 20) {
  if (!VIDEOS) return [];
  
  return VIDEOS
    .filter(v => v && appState.videoMetrics[v.id])
    .sort((a, b) => {
      const metricsA = appState.videoMetrics[a.id] || { likes: [], views: 0 };
      const metricsB = appState.videoMetrics[b.id] || { likes: [], views: 0 };
      
      const scoreA = (metricsA.likes?.length || 0) * 2 + (metricsA.views || 0);
      const scoreB = (metricsB.likes?.length || 0) * 2 + (metricsB.views || 0);
      
      return scoreB - scoreA;
    })
    .slice(0, limit);
}

/* ═══════════════════════════════════════════
   COMMENTS — LAZY MODULE LOADER
═══════════════════════════════════════════ */
// renderComments is called directly by openComments() (triggered by a
// static onclick on every video's comment button), and submitComment is
// called directly by the eager DOMContentLoaded keydown listener on
// #comment-input plus the FanFeed's alternate "reading" comment box —
// both reachable before this module has necessarily loaded, so both
// need permanent stubs, same reasoning as match-detail.js.
let _commentsModulePromise = null;
function _loadCommentsModule() {
  if (!_commentsModulePromise) {
    _commentsModulePromise = import('./comments.js');
  }
  return _commentsModulePromise;
}
window.renderComments = function (...args) {
  return _loadCommentsModule().then(mod => mod.renderComments(...args));
};
window.submitComment = function (...args) {
  return _loadCommentsModule().then(mod => mod.submitComment(...args));
};

// ════════════════════════════════════════════════════════════════
// 📤 SHARES SYSTEM - Multi-Platform
// ════════════════════════════════════════════════════════════════

function shareVideo(videoId, platform) {
  try {
    const v = VIDEOS.find(x => String(x.id) === String(videoId));
    if (!v) return;

    const title = v.title || 'Check out this amazing football highlight!';
    const deepLink = generateDeepLink(videoId);
    
    const shareUrls = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(title + '\n\n' + deepLink)}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title + ' ' + deepLink)}&hashtags=PitchSide,Football,Highlights`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(deepLink)}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(title)}`,
      copy: null
    };
    
    if (platform === 'copy') {
      navigator.clipboard.writeText(deepLink);
      showToast('✓ Link copied!');
    } else if (shareUrls[platform]) {
      window.open(shareUrls[platform], '_blank', 'width=600,height=400');
      
      // Update share count in Firebase
      updateShareCount(videoId);
    }
  } catch (error) {
    console.error('Share error:', error);
    showToast('Failed to share');
  }
}

async function updateShareCount(videoId) {
  try {
    const db = window._psDb;
    const fsApi = window._psFs;
    
    if (!db || !fsApi) return;
    if (!(window._psCurrentUser && window._psCurrentUser.uid)) return;   // guests can share; only signed-in shares are counted

    const metricsRef = fsApi.doc(db, 'videoMetrics', String(videoId));
    await fsApi.updateDoc(metricsRef, {
      shares: fsApi.increment(1),
      updatedAt: new Date(),
    }).catch(async (err) => {
      if (err.code === 'not-found') {
        await fsApi.setDoc(metricsRef, {
          videoId: String(videoId),
          likes: [],
          likeCount: 0,
          comments: 0,
          shares: 1,
          reposts: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    });
  } catch (error) {
    console.error('Update share count error:', error);
  }
}

// ════════════════════════════════════════════════════════════════
// 👥 FOLLOW SYSTEM - Real-Time User Following
// ════════════════════════════════════════════════════════════════



function generateDeepLink(videoId) {
  const baseUrl = window.location.origin;
  return `${baseUrl}?video=${videoId}`;
}

console.log('✅ All Interactions Loaded - Likes, Comments, Shares, Reposts, Follows');

// ════════════════════════════════════════════════════════════════
// STEP 10: CLEANUP ON LOGOUT
// ════════════════════════════════════════════════════════════════

function cleanupFirebaseListeners() {
  appState.unsubscribers.forEach(unsub => unsub());
  appState.unsubscribers = [];
  console.log('🧹 Firebase listeners cleaned up');
}

// ════════════════════════════════════════════════════════════════
// START UNIFIED FIREBASE
// ════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(initializeUnifiedFirebase, 2000);
});

console.log('✅ Unified Firebase Integration Module Loaded');


/* ═══════════════════════════════════════════
   WATCH PAGE LOGIC (YOUTUBE STYLE)
═══════════════════════════════════════════ */







// Override the existing openSBPlayer to use our new Watch Page
const originalOpenSBPlayer = window.openSBPlayer;
window.openSBPlayer = function(title, videoData) {
  openWatchPage(videoData);
};


/* ═══════════════════════════════════════════
   WATCH PAGE LOGIC (YOUTUBE STYLE)
   Unified for All Video Types
═══════════════════════════════════════════ */

function _highlightEsc(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[ch]));
}
function _decodeEntities(value) {
  if (value == null) return '';
  const t = document.createElement('textarea');
  t.innerHTML = String(value);
  return t.value;
}
const _HL_GENERIC_LABELS = ['youtube', 'highlightly', 'football', 'official', 'pitchside official', '@pitchside_official'];
function _hlId(v) { return String((v && (v.firestoreId || v.id || v.videoId)) || ''); }
function _hlIsLive(v) {
  const t = String((v && v.title) || '');
  return /🔴|livestream|live\s*stream|\blive\s*[:!|]|\blive\s+now\b|langsung|watch\s*along/i.test(t);
}
function _hlLabel(v) {
  const pick = x => {
    const s = _decodeEntities(x || '').trim();
    return (s && !_HL_GENERIC_LABELS.includes(s.toLowerCase())) ? s : '';
  };
  return pick(v.competition || v.league) || pick(v.channelTitle) || pick(v.channel);
}
function _highlightCount(value) {
  const count = Number(value);
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace('.0', '')}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace('.0', '')}K`;
  return String(Math.round(count));
}
function _highlightTeamName(team) {
  if (!team) return '';
  if (typeof team === 'string') return _decodeEntities(team);
  return _decodeEntities(team.name || team.shortName || team.displayName || '');
}
function _highlightDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function _highlightContext(v) {
  const m = v.match || v.fixture || {};
  const home = _highlightTeamName(v.homeTeam || v.home || m.homeTeam || m.home);
  const away = _highlightTeamName(v.awayTeam || v.away || m.awayTeam || m.away);
  const sv = v.score || v.result || m.score || {};
  let hs = v.homeScore ?? m.homeScore ?? sv.home ?? sv.homeScore;
  let as = v.awayScore ?? m.awayScore ?? sv.away ?? sv.awayScore;
  if ((hs == null || as == null) && typeof sv === 'string') {
    const mm = sv.match(/(\d+)\s*[-:]\s*(\d+)/);
    if (mm) { hs = mm[1]; as = mm[2]; }
  }
  const hasScore = hs != null && as != null && hs !== '' && as !== '';
  const venueRaw = v.venue || v.stadium || (m.venue && (m.venue.name || m.venue));
  const comp = _decodeEntities(v.competition || v.league || v.tournament || m.competition || '').trim();
  return {
    home, away,
    hasTeams: !!(home && away),
    hasScore,
    homeScore: hasScore ? hs : '',
    awayScore: hasScore ? as : '',
    competition: _HL_GENERIC_LABELS.includes(comp.toLowerCase()) ? '' : comp,
    date: _highlightDate(v.matchDate || m.date || v.publishedMs || v.publishedAt),
    venue: typeof venueRaw === 'string' ? _decodeEntities(venueRaw) : ''
  };
}
function _hlResolveSource(v) {
  const direct = v.videoUrl || v.src || v.url || '';
  if (direct && (/\.(mp4|mov|webm)(?:$|\?)/i.test(direct) || /cloudinary|firebasestorage|r2\.dev|cloudflarestorage/i.test(direct))) {
    return { src: direct, isNative: true };
  }
  if (v.embedUrl) return { src: v.embedUrl, isNative: false };
  if (v.embedHtml || v.embed) {
    const tmp = document.createElement('div');
    tmp.innerHTML = v.embedHtml || v.embed;
    const frame = tmp.querySelector('iframe');
    if (frame && frame.src) return { src: frame.src, isNative: false };
  }
  let ytId = '';
  const m = String(direct).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (m) ytId = m[1];
  else {
    const raw = String(v.youtubeId || v.videoId || '').replace('yt_', '');
    if (/^[\w-]{11}$/.test(raw)) ytId = raw;
  }
  if (ytId) return { src: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&autoplay=1`, isNative: false };
  if (direct && /embed|player/i.test(direct)) return { src: direct, isNative: false };
  return { src: '', isNative: false };
}

/* ── Highlight interactions: likes, saves, views, share ──────────────
   Per-user state  → userInteractions/{uid}_{like|save}_{videoId}
   Public counters → highlightStats/{videoId} { likes, views }       */
let _watchCurrent = null;
const _hl = { stats: {}, statsAt: 0, likes: new Set(), saves: savedHighlights, uid: null, loading: null, viewed: new Set(), busy: false };
function _hlUid() { const u = window._psCurrentUser; return (u && u.uid) ? u.uid : null; }
function _hlToast(msg) { if (typeof showToast === 'function') showToast(msg); }
async function _hlLoadUser() {
  const uid = _hlUid();
  if (!uid) return;
  if (_hl.uid === uid && _hl.loading) return _hl.loading;
  _hl.uid = uid;
  _hl.loading = (async () => {
    try {
      const { db, collection, query, where, getDocs } = window._psFs || {};
      if (!db) { _hl.loading = null; return; }
      const snap = await getDocs(query(collection(db, 'userInteractions'), where('userId', '==', uid)));
      const likes = new Set(), saves = new Set();
      snap.forEach(d => {
        const x = d.data();
        if (x.type === 'like') likes.add(String(x.targetId));
        if (x.type === 'save') saves.add(String(x.targetId));
      });
      _hl.likes = likes; savedHighlights.clear(); saves.forEach(id => savedHighlights.add(id)); _hl.saves = savedHighlights;
    } catch (e) { console.warn('[Highlights] could not load your likes/saves:', e); _hl.loading = null; }
  })();
  return _hl.loading;
}
async function _hlLoadStats(force) {
  if (!force && Date.now() - _hl.statsAt < 60000) return;
  try {
    const { db, collection, query, limit, getDocs } = window._psFs || {};
    if (!db) return;
    const snap = await getDocs(query(collection(db, 'highlightStats'), limit(500)));
    snap.forEach(d => { _hl.stats[d.id] = d.data(); });
    _hl.statsAt = Date.now();
  } catch (e) { console.warn('[Highlights] could not load stats:', e); }
}
function _hlScore(v) { const s = _hl.stats[_hlId(v)] || {}; return Math.max(0, s.views || 0) + Math.max(0, s.likes || 0) * 5; }
function _watchRefreshButtons() {
  if (!_watchCurrent) return;
  const id = _hlId(_watchCurrent);
  const likeBtn = document.querySelector('.highlight-action-like');
  const saveBtn = document.getElementById('watch-save-btn');
  const saveLbl = document.getElementById('watch-save-label');
  const countEl = document.getElementById('watch-like-count');
  if (likeBtn) likeBtn.classList.toggle('active', _hl.likes.has(id));
  if (saveBtn) saveBtn.classList.toggle('active', _hl.saves.has(id));
  if (saveLbl) saveLbl.textContent = _hl.saves.has(id) ? 'Saved' : 'Save';
  if (countEl) countEl.textContent = _highlightCount((_hl.stats[id] || {}).likes);
}
async function _hlCountView(id) {
  if (!id || _hl.viewed.has(id)) return;
  _hl.viewed.add(id);
  try {
    const { db, doc, setDoc, increment } = window._psFs || {};
    if (!db || !_hlUid()) return;
    await setDoc(doc(db, 'highlightStats', id), { views: increment(1) }, { merge: true });
    const s = _hl.stats[id] = _hl.stats[id] || {};
    s.views = (s.views || 0) + 1;
  } catch (e) { console.warn('[Highlights] view not counted:', e); }
}
async function _hlToggle(type) {
  if (!_watchCurrent || _hl.busy) return;
  const uid = _hlUid();
  if (!uid) { psRequireLogin('Sign in to ' + (type === 'like' ? 'like' : 'save') + ' highlights'); return; }
  const { db, doc, setDoc, deleteDoc, increment, serverTimestamp } = window._psFs || {};
  if (!db) { _hlToast('Still connecting. Try again in a moment.'); return; }
  const id = _hlId(_watchCurrent);
  const set = type === 'like' ? _hl.likes : _hl.saves;
  const was = set.has(id);
  const stat = _hl.stats[id] = _hl.stats[id] || {};
  _hl.busy = true;
  if (was) set.delete(id); else set.add(id);
  if (type === 'like') stat.likes = Math.max(0, (stat.likes || 0) + (was ? -1 : 1));
  _watchRefreshButtons();
  const ref = doc(db, 'userInteractions', `${uid}_${type}_${id}`);
  try {
    if (was) await deleteDoc(ref);
    else await setDoc(ref, { userId: uid, type, targetId: id, timestamp: serverTimestamp() });
    if (type === 'like') await setDoc(doc(db, 'highlightStats', id), { likes: increment(was ? -1 : 1) }, { merge: true });
    _hlToast(type === 'like' ? (was ? 'Like removed' : 'Liked') : (was ? 'Removed from saved' : 'Saved to your highlights'));
  } catch (e) {
    console.error('[Highlights] ' + type + ' failed:', e);
    if (was) set.add(id); else set.delete(id);
    if (type === 'like') stat.likes = Math.max(0, (stat.likes || 0) + (was ? 1 : -1));
    _watchRefreshButtons();
    _hlToast('Could not update. Check your connection and try again.');
  } finally { _hl.busy = false; }
}
async function _watchShare() {
  if (_watchCurrent) _psOpenShareSheet(_hlId(_watchCurrent));
}
function _hlOpenFromUrl() {
  const _qs = new URLSearchParams(location.search);
  const id = _qs.get('v') || _qs.get('highlight');
  if (!id) return;
  let tries = 0;
  const timer = setInterval(() => {
    tries++;
    const v = window.VIDEOS && window.VIDEOS.find(x => _hlId(x) === id);
    if (v && window._psCurrentUser) {
      clearInterval(timer);
      history.replaceState(null, '', location.pathname);
      if (v.userPost || v.playerPost) openFanFeedOverlay(v.id); else openWatchPage(v);
    } else if (tries > 40) clearInterval(timer);
  }, 600);
}
document.addEventListener('DOMContentLoaded', _hlOpenFromUrl);

function _watchApplyMeta(v) {
  const ctx = _highlightContext(v);
  const titleEl = document.getElementById('watch-video-title');
  const title = _decodeEntities(v.title || (ctx.hasTeams ? `${ctx.home} vs ${ctx.away}` : 'Football highlight'));
  if (titleEl) titleEl.textContent = title.replace(/\u2019/g, "'");
  const comp = ctx.competition || _hlLabel(v);
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('watch-competition', comp);
  set('watch-match-date', ctx.date);
  const dot = document.getElementById('watch-meta-dot');
  if (dot) dot.style.display = (comp && ctx.date) ? '' : 'none';
  const meta = document.getElementById('watch-meta');
  if (meta) meta.style.display = (comp || ctx.date) ? '' : 'none';
  const card = document.getElementById('watch-match-card');
  if (card) card.style.display = ctx.hasTeams ? '' : 'none';
  set('watch-home-team', ctx.home);
  set('watch-away-team', ctx.away);
  set('watch-home-score', ctx.homeScore);
  set('watch-away-score', ctx.awayScore);
  const score = document.getElementById('watch-score');
  if (score) score.classList.toggle('no-score', !ctx.hasScore);
  const sep = document.getElementById('watch-score-sep');
  if (sep) sep.textContent = ctx.hasScore ? '\u2014' : 'vs';
  const venueRow = document.getElementById('watch-venue-row');
  if (venueRow) venueRow.style.display = ctx.venue ? '' : 'none';
  set('watch-stadium', ctx.venue);
  _watchRefreshButtons();
}

function _highlightPayload(video) {
  return JSON.stringify(video).replace(/\\/g, '\\\\').replace(/'/g, '&#39;');
}
function _highlightThumb(video, size = '320x180') {
  const fallback = 'data:image/svg+xml;utf8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"%3E%3Crect width="320" height="180" fill="%230d1714"%2F%3E%3Cpath d="M0 140 110 70 178 112 245 52 320 100V180H0Z" fill="%23133c2d"%2F%3E%3Ccircle cx="160" cy="90" r="25" fill="none" stroke="%2334d399" stroke-width="3"%2F%3E%3C%2Fsvg%3E';
  return video.thumbnail || video.poster || fallback;
}
function _renderHighlightCard(video, variant) {
  const title = _decodeEntities(video.title || 'Football highlight');
  const channel = _hlLabel(video) || 'PitchSide';
  const meta = _highlightDate(video.matchDate || video.publishedMs || video.publishedAt) || (variant === 'trending' ? 'Trending' : 'Latest');
  const thumb = _highlightThumb(video);
  const key = String(_hlId(video));
  window._wpMap = window._wpMap || {};
  window._wpMap[key] = video;
  const flag = variant === 'trending' ? '<span class="hl-card-flag">Trending</span>' : '';
  return `<button class="latest-highlight-card" data-wpid="${_highlightEsc(key)}" onclick="swapWatchVideoById(this.dataset.wpid)">
    <span class="latest-highlight-thumb"><img src="${_highlightEsc(thumb)}" alt="" loading="lazy" onerror="this.style.display='none'">${flag}<span class="highlight-play-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></span>
    <span class="latest-card-title">${_highlightEsc(title)}</span>
    <span class="latest-card-meta">${_highlightEsc(channel)} · ${_highlightEsc(meta)}</span>
  </button>`;
}
function swapWatchVideoById(id) {
  const v = window._wpMap && window._wpMap[id];
  if (v) swapWatchVideo(v);
}
function _openNewsById(id) {
  const n = window._newsLookup && window._newsLookup[id];
  if (n) openNewsReader(n); else showToast('Article not available');
}
function openWatchPage(videoData) {
  if (!videoData) return;
  const overlay = document.getElementById('watch-page-overlay');
  const playerBody = document.getElementById('watch-player-body');
  const titleEl = document.getElementById('watch-video-title');
  if (!overlay || !playerBody || !titleEl) return;
  _watchCurrent = videoData;
  _watchApplyMeta(videoData);

  const resolved = _hlResolveSource(videoData);
  let src = resolved.src;
  const isNative = resolved.isNative;
  if (isNative) {
    playerBody.innerHTML = `<video src="${_highlightEsc(src)}" controls autoplay playsinline style="width:100%;height:100%;background:#050505;"></video>`;
  } else if (src) {
    if (typeof cleanEmbedUrl === 'function') src = cleanEmbedUrl(src);
    playerBody.innerHTML = `<div class="highlight-embed-shell"><iframe src="${_highlightEsc(src)}" title="${_highlightEsc(titleEl.textContent)}" allowfullscreen allow="autoplay; fullscreen; picture-in-picture; encrypted-media"></iframe><div class="highlight-embed-shade"></div></div>`;
  } else {
    playerBody.innerHTML = `<div class="highlight-unavailable"><span>⚽</span><strong>Highlight unavailable</strong><small>Try another match clip.</small></div>`;
  }
  renderHighlightSections(videoData);
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  const _openedId = _hlId(videoData);
  Promise.all([_hlLoadStats(false), _hlLoadUser()]).then(() => {
    if (_watchCurrent === videoData && overlay.classList.contains('open')) {
      _watchRefreshButtons();
      renderHighlightSections(videoData);
    }
  });
  _hlCountView(_openedId);
}
function closeWatchPage() {
  const overlay = document.getElementById('watch-page-overlay');
  const playerBody = document.getElementById('watch-player-body');
  if (overlay) overlay.classList.remove('open');
  if (playerBody) playerBody.innerHTML = '';
  document.body.style.overflow = '';
}
function handleWatchSearch(focusSearch) {
  closeWatchPage();
  if (typeof switchPage === 'function') switchPage('highlights');
  if (focusSearch) {
    const input = document.getElementById('hl-search');
    if (input) setTimeout(() => input.focus(), 150);
  }
}
function renderHighlightSections(currentVideo) {
  const cur = _hlId(currentVideo);
  const pool = (window.VIDEOS || []).filter(v => v && _hlId(v) !== cur && !v.userPost && !v.playerPost && !_hlIsLive(v));
  const latest = [...pool].sort((a, b) => (b.publishedMs || 0) - (a.publishedMs || 0)).slice(0, 6);
  const trending = pool.filter(v => _hlScore(v) > 0).sort((a, b) => _hlScore(b) - _hlScore(a)).slice(0, 5);
  const latestGrid = document.getElementById('watch-latest-grid');
  const trendingGrid = document.getElementById('watch-trending-grid');
  const latestSec = document.getElementById('watch-latest-section');
  const trendingSec = document.getElementById('watch-trending-section');
  if (latestGrid) latestGrid.innerHTML = latest.map(v => _renderHighlightCard(v, 'latest')).join('');
  if (trendingGrid) trendingGrid.innerHTML = trending.map(v => _renderHighlightCard(v, 'trending')).join('');
  if (latestSec) latestSec.style.display = latest.length ? '' : 'none';
  if (trendingSec) trendingSec.style.display = trending.length ? '' : 'none';
}
function renderRelatedVideos(currentVideo) {
  renderHighlightSections(currentVideo);
}
function swapWatchVideo(videoData) {
  openWatchPage(videoData);
  const scroller = document.querySelector('.highlights-scroll');
  if (scroller) scroller.scrollTop = 0;
}
function toggleWatchAction(btn, type) {
  if (type === 'like') _hlToggle('like');
}
function handleWatchAction(action) {
  if (action === 'save') _hlToggle('save');
  else if (action === 'share') _watchShare();
}

// ── OVERRIDE ALL EXISTING PLAYER FUNCTIONS ──
// Fan/player posts now open the TikTok-style swipe feed instead of the
// YouTube-style watch page. Official highlights are completely untouched.
window.openSBPlayer = function(title, videoData) { _ffRouteToPlayer(videoData); };
window.openHlPlayer = function(id, title, videoUrl, embedHtml, thumbnail, ytSearch, videoId) {
  _ffRouteToPlayer({ id, title, videoUrl, embedHtml, thumbnail, videoId });
};
const originalOpenHlPlayerById = window.openHlPlayerById;
window.openHlPlayerById = function(id) {
  let v = window._hlVideoMap && window._hlVideoMap[id];
  if (!v) v = (typeof VIDEOS !== 'undefined') && VIDEOS.find(x => String(x.id) === String(id));
  if (v) _ffRouteToPlayer(v);
  else if (originalOpenHlPlayerById) originalOpenHlPlayerById(id);
};
window.openMyVideoPlayer = function(idx) {
  const list = window._mvCurrentList || [];
  const v = list[idx];
  if (v) {
    try { _exAutoStop(); } catch (e) {}
    const modal = document.getElementById('my-videos-overlay');
    if (modal) modal.classList.remove('open');
    openFanFeedOverlay(v.id, list);
  }
};

// Single decision point: fan/player post → TikTok swipe feed. Everything else
// (official highlights, news, bot content) → the existing YouTube-style page.
function _ffRouteToPlayer(v) {
  try { _exAutoStop(); } catch (e) {}
  if (v && (v.userPost || v.playerPost)) {
    openFanFeedOverlay(v.id);
  } else {
    openWatchPage(v);
  }
}


/* ═══════════════════════════════════════════
   TIKTOK-STYLE FAN FEED (full-screen vertical swipe)
   Opens on demand — triggered from the same tap you
   already use for every video (openHlPlayerById), for
   fan/player posts only. Official highlights keep the
   existing YouTube-style watch page untouched.
═══════════════════════════════════════════ */
let _ffObserver = null;
let _ffMuted = false; // TikTok plays with sound by default — silence was the bug
let _ffCurrentPosts = [];

// Reads the actual video URL the same way openWatchPage does,
// since fan posts store it as videoUrl (not "src" — that assumption
// was wrong in an earlier version and caused "No fan videos yet").
function _ffGetVideoSrc(v) {
  return v.videoUrl || v.src || v.url || '';
}

// ── HLS playback support for Cloudflare Stream videos ──
// Safari plays .m3u8 natively; every other mobile/desktop browser (Chrome,
// the majority of your users on Android) needs hls.js to play adaptive
// streams. Legacy videos already uploaded to R2 are plain .mp4 and don't
// need any of this — they just use src directly, same as before.
let _hlsJsLoadPromise = null;
function _loadHlsJs() {
  if (window.Hls) return Promise.resolve();
  if (_hlsJsLoadPromise) return _hlsJsLoadPromise;
  _hlsJsLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load hls.js'));
    document.head.appendChild(script);
  });
  return _hlsJsLoadPromise;
}

// Staged loading for one slide: shows a spinner while the main video is
// buffering, then starts the next slide once this one is really playing, so
// the video on screen always gets the bandwidth first. The blurred backdrop
// is just the thumbnail now (a second live video with a blur filter on top
// was what made phones hang).
function _ffBindSlideVideo(slideEl) {
  const fg = slideEl.querySelector('video.ff-video');
  const bg = slideEl.querySelector('video.ff-video-bg');
  const frame = slideEl.querySelector('.ff-video-frame');
  if (!fg || fg.dataset.bound === '1') return;
  fg.dataset.bound = '1';
  const spinOn = () => { if (frame) frame.classList.add('ff-buffering'); };
  const spinOff = () => { if (frame) frame.classList.remove('ff-buffering'); };
  ['loadstart', 'waiting', 'stalled'].forEach(ev => fg.addEventListener(ev, spinOn));
  ['playing', 'canplay', 'error'].forEach(ev => fg.addEventListener(ev, spinOff));
  // Auto-swipe: when ON the clip plays once, then the feed moves to the next video
  const _syncLoop = () => { fg.loop = !psPrefs.get('autoSwipe'); };
  _syncLoop();
  fg.addEventListener('play', _syncLoop);
  fg.addEventListener('ended', () => { if (psPrefs.get('autoSwipe')) _ffAutoAdvance(slideEl); });
  fg.addEventListener('playing', () => {
    try { fg.playbackRate = _ffRate; } catch (e) {}
    if (slideEl.dataset.nextWarmed === '1') return;
    slideEl.dataset.nextWarmed = '1';
    const next = slideEl.nextElementSibling;
    const nv = next && next.querySelector('video.ff-video');
    if (nv && nv.dataset.videoUrl) setTimeout(() => _ffAttachVideoSource(nv, nv.dataset.videoUrl, true), 600);
  });
}
function _ffPosterAttr(v) {
  const t = (v && v.thumbnail) ? applyCloudinaryQuality(v.thumbnail) : '';
  return t && t.length > 10 ? ` poster="${_h(t)}"` : '';
}

// Attaches the right playback method to a <video> element based on the URL.
// Safe to call multiple times on the same element — it no-ops if already wired.
async function _ffAttachVideoSource(videoEl, url, warmOnly) {
  if (!videoEl || !url || videoEl.dataset.srcWired === url) return;
  videoEl.dataset.srcWired = url;
  if (videoEl.classList.contains('ff-video') && !warmOnly) videoEl.preload = 'auto';

  const isHls = url.includes('.m3u8');
  if (!isHls) {
    videoEl.src = url; // legacy R2 mp4 — unchanged behavior
    return;
  }

  const canPlayNatively = videoEl.canPlayType('application/vnd.apple.mpegurl');
  if (canPlayNatively) {
    videoEl.src = url; // Safari / iOS — native HLS support
    return;
  }

  try {
    await _loadHlsJs();
    const hls = new window.Hls({
      maxBufferLength: 15,   // keep buffering modest on mobile data
      startLevel: 0,         // start at the LOWEST quality tier, not an auto-guess.
                             // On a weak connection, guessing high means the video
                             // buffer runs dry (frozen frame, audio keeps playing —
                             // audio needs far less bandwidth so it doesn't stall the
                             // same way). Starting low loads fast and reliably, then
                             // hls.js raises quality automatically once it has a real
                             // bandwidth measurement.
    });
    hls.loadSource(url);
    hls.attachMedia(videoEl);
    videoEl._hlsInstance = hls; // kept so we can pause/resume loading or destroy it later
    videoEl._hlsRetries = 0;

    // hls.js does NOT auto-recover from a dropped connection or a stalled
    // fragment on its own — without this handler, one network hiccup kills
    // playback permanently and it just sits frozen (this was the actual
    // cause of videos only resuming after backgrounding the app: nothing
    // in here was ever asking it to retry).
    hls.on(window.Hls.Events.ERROR, (event, data) => {
      if (!data.fatal) return; // non-fatal errors are hls.js recovering on its own already
      videoEl._hlsRetries = (videoEl._hlsRetries || 0) + 1;
      const tooManyRetries = videoEl._hlsRetries > 4;
      if (tooManyRetries) {
        console.warn('[FanFeed] HLS giving up after repeated errors:', data.type);
        _ffShowVideoRetry(videoEl, url);
        return;
      }
      switch (data.type) {
        case window.Hls.ErrorTypes.NETWORK_ERROR:
          console.warn('[FanFeed] HLS network error, retrying load…', data.details);
          hls.startLoad();
          break;
        case window.Hls.ErrorTypes.MEDIA_ERROR:
          console.warn('[FanFeed] HLS media error, attempting recovery…', data.details);
          hls.recoverMediaError();
          break;
        default:
          console.warn('[FanFeed] HLS unrecoverable error:', data.type, data.details);
          _ffShowVideoRetry(videoEl, url);
          break;
      }
    });
  } catch (e) {
    console.warn('[FanFeed] hls.js failed to load, video will not play:', e);
    _ffShowVideoRetry(videoEl, url);
  }
}

// Shown when a video genuinely can't recover on its own — an honest "tap to
// retry" instead of a spinner that quietly spins forever with no way out.
function _ffShowVideoRetry(videoEl, url) {
  const slide = videoEl.closest('.ff-slide');
  if (!slide || slide.querySelector('.ff-retry-overlay')) return;
  const overlay = document.createElement('div');
  overlay.className = 'ff-retry-overlay';
  overlay.innerHTML = `
    <div style="text-align:center;color:#fff;">
      <div style="font-size:32px;">📡</div>
      <div style="font-size:13px;font-weight:600;margin:6px 0 10px;">Connection trouble — video paused</div>
      <div style="display:inline-block;padding:8px 18px;background:#10b981;border-radius:20px;font-size:13px;font-weight:700;">Tap to retry</div>
    </div>`;
  overlay.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:5;cursor:pointer;';
  overlay.onclick = () => {
    overlay.remove();
    videoEl.dataset.srcWired = '';
    videoEl._hlsRetries = 0;
    if (videoEl._hlsInstance) { try { videoEl._hlsInstance.destroy(); } catch (e) {} videoEl._hlsInstance = null; }
    _ffAttachVideoSource(videoEl, url).then(() => videoEl.play().catch(() => {}));
  };
  slide.appendChild(overlay);
}

function openFanFeedOverlay(startVideoId, postsOverride) {
  const container = document.getElementById('fanfeed-container');
  const slidesEl = document.getElementById('fanfeed-slides');
  if (!container || !slidesEl) return;

  // Kick off the hls.js download the instant the feed opens, in parallel
  // with everything else below, instead of waiting until the first video
  // actually needs it. Safari doesn't need this (native HLS support), so
  // this only matters on Chrome/Android — but on a slow connection that's
  // a real extra network round-trip stacked directly in front of the
  // first frame the person expects to see. No-op if it's already loaded
  // or loading (see _loadHlsJs's own caching).
  if (!(document.createElement('video').canPlayType('application/vnd.apple.mpegurl'))) {
    _loadHlsJs().catch(() => {}); // failure here just means the normal per-video path retries it
  }

  const feedSource = Array.isArray(postsOverride) ? postsOverride : (typeof VIDEOS !== 'undefined' ? VIDEOS : []);
  const posts = feedSource.filter(
    v => v.userPost && !v.playerPost
      && ((v.mediaType === 'image' || v.isImage) ? !!(v.src || v.thumbnail || v.embedUrl) : !!_ffGetVideoSrc(v))
      && !(appState.blockedUsers || []).includes(v.userId || v.uid)
      && !_psHiddenPosts().includes(String(v.id))
  );

  window._ffMyVideosMode = Array.isArray(postsOverride);
  window._ffMorePageLoader = window._ffMyVideosMode ? window._psLoadMoreMyVideos : window._psLoadMorePosts;
  window._ffPageRequestPending = false;
  window._ffFeedEnded = false;
  window._ffPageRetrying = false;
  if (!posts.length) {
    slidesEl.innerHTML = `<div class="ff-empty">
      <div style="font-size:48px;">⚽</div>
      <div style="font-weight:700;font-size:15px;">No fan videos yet</div>
      <div style="font-size:12px;color:rgba(255,255,255,.6);">Be the first to post one!</div>
    </div>`;
  } else {
    _ffCurrentPosts = posts;
    slidesEl.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} _ffReleaseVideoMemory(v); });
    const orderedPosts = Array.isArray(postsOverride) ? posts : _ffShuffle(posts);
    slidesEl.innerHTML = orderedPosts.map(v => _ffRenderSlide(v)).join('');
    _ffWireNewSlides();

    // Start real Firestore listeners for every video shown, so likes/comments/
    // views update live instead of being frozen at whatever they were on load.
    posts.forEach(v => _ffSubscribeMetrics(v.id));
    _ffSyncFollowBadges();
  }

  container.style.display = 'block';
  document.body.style.overflow = 'hidden';
  _ffSetChromeHidden(true);
  _ffSetupPreciseVerticalSwipe();

  // Jump straight to the video that was actually tapped, instantly (no animation)
  if (startVideoId != null) {
    const targetSlide = document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(String(startVideoId))}"]`);
    if (targetSlide) targetSlide.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  // Start fetching the video the person actually tapped right now, before
  // the scroll observer gets around to it.
  const _primeSlide = (startVideoId != null && document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(String(startVideoId))}"]`))
    || document.querySelector('#fanfeed-slides .ff-slide');
  const _primeVideo = _primeSlide && _primeSlide.querySelector('video.ff-video');
  if (_primeVideo && _primeVideo.dataset.videoUrl) _ffAttachVideoSource(_primeVideo, _primeVideo.dataset.videoUrl);
  _hlLoadUser().then(() => document.querySelectorAll('#fanfeed-slides [data-save-btn]').forEach(b => _psSaveUIRefresh(b.dataset.saveBtn)));
}

// Hides/restores the bottom nav bar and the floating "+" post button while
// the fan feed is open — they were showing through behind the video before.
function _ffSetChromeHidden(hidden) {
  const nav = document.querySelector('.nav');
  const postBtn = document.getElementById('global-post-btn');
  if (nav) nav.style.display = hidden ? 'none' : '';
  if (postBtn) postBtn.style.display = hidden ? 'none' : '';
}

// Simple in-feed search: filters posts by caption/poster and jumps straight
// to whichever one you tap, matching the "search at the top of every video"
// reference you shared.
function _ffOpenSearch() {
  let overlay = document.getElementById('ff-search-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'ff-search-overlay';
    overlay.className = 'ff-search-overlay';
    overlay.innerHTML = `
      <div class="ff-search-bar">
        <button class="ff-search-back" onclick="_ffCloseSearch()">←</button>
        <input type="text" id="ff-search-input" placeholder="Find related content" autocomplete="off">
      </div>
      <div id="ff-search-results" class="ff-search-results"></div>`;
    document.body.appendChild(overlay);
    document.getElementById('ff-search-input').addEventListener('input', (e) => _ffRunSearch(e.target.value));
  }
  overlay.classList.add('open');
  setTimeout(() => document.getElementById('ff-search-input').focus(), 50);
}

function _ffCloseSearch() {
  const overlay = document.getElementById('ff-search-overlay');
  if (overlay) overlay.classList.remove('open');
}

function _ffRunSearch(term) {
  const results = document.getElementById('ff-search-results');
  if (!results) return;
  const q = (term || '').trim().toLowerCase();
  if (!q) { results.innerHTML = ''; return; }
  const pool = (typeof VIDEOS !== 'undefined' ? VIDEOS : []);
  const matches = pool.filter(v =>
    (v.title || '').toLowerCase().includes(q) ||
    (v.poster || '').toLowerCase().includes(q)
  ).slice(0, 30);

  if (!matches.length) {
    results.innerHTML = '<div style="padding:24px;text-align:center;color:rgba(255,255,255,.5);font-size:13px;">No matches</div>';
    return;
  }
  results.innerHTML = matches.map(v => `
    <div class="ff-search-result" onclick="_ffCloseSearch(); _ffJumpToSlide('${_esc(String(v.id))}');">
      <img src="${_h(v.thumbnail || '')}" onerror="this.style.display='none'">
      <div>
        <div class="ff-search-result-title">${_h((v.title || '').slice(0, 70))}</div>
        <div class="ff-search-result-poster">${_h(v.poster || '')}</div>
      </div>
    </div>`).join('');
}

// Wires swipe-to-profile gestures on any slides that don't have them yet
// (used both on first render and after the infinite-loop extends the feed).
function _ffWireNewSlides() {
  document.querySelectorAll('#fanfeed-slides .ff-slide').forEach(slideEl => {
    if (slideEl.dataset.wired === '1') return;
    slideEl.dataset.wired = '1';
    const uid = slideEl.dataset.uid || '';
    const posterEl = slideEl.querySelector('.ff-poster');
    const posterName = posterEl ? posterEl.textContent : '@pitchside';
    _ffAttachSwipeHandlers(slideEl, uid, posterName);

    // Set up playback source (HLS via hls.js, or plain mp4 src for legacy posts)
    // Do NOT attach every slide's video here. Doing that made the phone open
    // two network streams per post (the main video plus its blurred
    // background copy) all at once, so the video you tapped had to fight
    // every other post for bandwidth. Loading is now staged instead:
    // the visible slide first, then its blurred copy, then the next slide.
    _ffBindSlideVideo(slideEl);

    // Re-sync like/comment state onto this (possibly brand-new, from a loop
    // restart) DOM node using whatever's already cached from the listener —
    // the listener won't re-fire just because new elements appeared, so
    // without this, a reshuffled repeat of an already-liked video would
    // show the default/unliked template state instead of the real one.
    const videoId = slideEl.dataset.videoId;
    if (videoId && appState.videoMetrics[videoId]) {
      updateVideoMetricsUI(videoId);
    }

    // Always resolve the poster's CURRENT name/handle/avatar live (unless
    // this is your own post, which already rendered from live profileData
    // above) — so a post never stays stuck showing a stale name forever.
    const myUidForWire = (window._psCurrentUser && window._psCurrentUser.uid) || null;
    if (uid) {
      _resolveFeedIdentity(uid, slideEl);
    }
  });
  setupFanFeedObserver();
}

// Subscribes to a video's real-time metrics exactly once per session —
// reuses the app's existing loadVideoMetrics()/onSnapshot pipeline, it's
// just never been connected to the fan-feed DOM before.
const _ffSubscribedVideoIds = new Set();
function _ffSubscribeMetrics(videoId) {
  if (_ffSubscribedVideoIds.has(videoId)) return;
  _ffSubscribedVideoIds.add(videoId);
  try { if (typeof loadVideoMetrics === 'function') loadVideoMetrics(videoId); } catch (e) {}
}

// Keeps every visible follow badge in sync with appState.following —
// called on open, and again automatically whenever updateFollowUI() runs
// (that hook is added right after this function, see below).
function _ffSyncFollowBadges() {
  const following = (typeof appState !== 'undefined' && appState.following) ? appState.following : [];
  document.querySelectorAll('#fanfeed-slides .ff-follow-badge[data-follow-uid]').forEach(badge => {
    const uid = badge.dataset.followUid;
    if (!uid) return;
    badge.textContent = following.includes(uid) ? '✓' : '+';
  });
}

function closeFanFeedOverlay() {
  const container = document.getElementById('fanfeed-container');
  if (!container) return;
  container.style.display = 'none';
  document.body.style.overflow = '';
  _ffSetChromeHidden(false);
  document.querySelectorAll('#fanfeed-slides video').forEach(v => { v.pause(); _ffReleaseVideoMemory(v); });
  if (_ffObserver) { _ffObserver.disconnect(); _ffObserver = null; }
  window._ffMyVideosMode = false;
}

function _ffAvatarInitial(name) {
  // .charAt(0) grabs one UTF-16 code unit — for an emoji display name like
  // "💯💯" that's only HALF of the surrogate pair, which renders as a
  // broken "missing glyph" box instead of the emoji. Array.from() splits by
  // actual Unicode code point instead, so the full emoji survives intact.
  const clean = (name || '?').replace('@', '').trim();
  const first = Array.from(clean)[0] || '?';
  return /\p{L}/u.test(first) ? first.toUpperCase() : first;
}

// One-time-per-user lookup of a poster's CURRENT avatar for posts saved
// before posterAvatar existed, or posted before they'd set a picture.
// Cached in memory so a feed with 20 posts from the same person only
// fetches once, and backfills the post doc so this never has to run again.
const _avatarLookupCache = {};
async function _resolveCreatorAvatar(userId, videoId) {
  if (Object.prototype.hasOwnProperty.call(_avatarLookupCache, userId)) {
    const cached = _avatarLookupCache[userId];
    if (cached) _patchCreatorAvatarDOM(videoId, cached);
    return;
  }
  const { doc, getDoc, db, updateDoc } = window._psFs || {};
  if (!doc || !getDoc || !db) return;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    const url = snap.exists() ? (snap.data().avatarUrl || null) : null;
    _avatarLookupCache[userId] = url;
    if (url) {
      _patchCreatorAvatarDOM(videoId, url);
      // Backfill so future renders of this same post skip the lookup entirely
      if (updateDoc) {
        try { await updateDoc(doc(db, 'posts', String(videoId)), { posterAvatar: url }); }
        catch (e) { /* fine if this post isn't in 'posts' (e.g. seed data) */ }
      }
    }
  } catch (e) { console.warn('[Avatar] lookup failed:', e); }
}
function _patchCreatorAvatarDOM(videoId, url) {
  const wrap = document.querySelector('#tt-side-actions-' + videoId + ' .tt-creator-avatar');
  if (wrap) wrap.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
}

// A poster's name/handle/avatar are resolved LIVE from their current
// users/{uid} profile doc, never trusted from what was frozen onto the
// post at creation time — so if someone changes their display name or
// username later, every past post they made reflects it immediately,
// everywhere, instead of staying stuck with whatever was true the moment
// they hit post. Cached per uid so a feed with many posts from the same
// person only ever fetches once.
const _identityCache = {};
async function _resolveFeedIdentity(userId, slideEl) {
  if (!userId || !slideEl) return;
  if (Object.prototype.hasOwnProperty.call(_identityCache, userId)) {
    if (_identityCache[userId]) _applyIdentityToSlide(slideEl, _identityCache[userId]);
    return;
  }
  const { doc, getDoc, db } = window._psFs || {};
  if (!doc || !getDoc || !db) return;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    const d = snap.exists() ? snap.data() : null;
    const identity = d ? { name: d.name || d.username || '', handle: d.handle || '', avatarUrl: d.avatarUrl || '' } : null;
    _identityCache[userId] = identity;
    if (identity) _applyIdentityToSlide(slideEl, identity);
  } catch (e) { console.warn('[Identity] lookup failed:', e); }
}
function _applyIdentityToSlide(slideEl, identity) {
  if (!identity) return;
  const posterEl = slideEl.querySelector('.ff-poster');
  if (posterEl && identity.name) {
    const handleTxt = identity.handle ? '@' + identity.handle : '';
    const handleSpan = (handleTxt && handleTxt !== identity.name)
      ? ` <span style="font-weight:400;color:#6E7166;font-size:12px;">${_h(handleTxt)}</span>` : '';
    posterEl.innerHTML = `${_h(identity.name)}${handleSpan}`;
  }
  const avatarEl = slideEl.querySelector('.ff-avatar');
  if (avatarEl && identity.avatarUrl && !avatarEl.querySelector('img')) {
    avatarEl.innerHTML = `<img src="${identity.avatarUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
  }
}

// ── ONE shared avatar pipeline ──────────────────────────────────────
// Any element carrying data-av-uid="<uid>" gets that user's CURRENT photo
// (from users/{uid}, cached). Any element carrying data-hdl-uid="<uid>"
// gets their CURRENT @handle. Use it everywhere an avatar is drawn
// (Explore cards, comments, War Room) instead of trusting data frozen
// onto a post/comment/message at write time.
async function _psFetchIdentity(uid) {
  if (!uid) return null;
  const me = window._psCurrentUser && window._psCurrentUser.uid;
  if (uid === me && typeof profileData !== 'undefined' && profileData.avatarUrl) {
    return { name: profileData.name || '', handle: profileData.handle || '', avatarUrl: profileData.avatarUrl };
  }
  if (Object.prototype.hasOwnProperty.call(_identityCache, uid)) return _identityCache[uid];
  const { doc, getDoc, db } = window._psFs || {};
  if (!doc || !getDoc || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    const d = snap.exists() ? snap.data() : null;
    const identity = d ? { name: d.name || d.username || '', handle: d.handle || '', avatarUrl: d.avatarUrl || '' } : null;
    _identityCache[uid] = identity;
    return identity;
  } catch (e) { console.warn('[Identity] lookup failed:', e); return null; }
}
async function _psHydrateAvatars(root) {
  const scope = root || document;
  const avs = scope.querySelectorAll('[data-av-uid]');
  for (const el of avs) {
    const id = await _psFetchIdentity(el.dataset.avUid);
    if (id && id.avatarUrl) {
      el.innerHTML = `<img src="${_h(id.avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    }
  }
  const hdls = scope.querySelectorAll('[data-hdl-uid]');
  for (const el of hdls) {
    const id = await _psFetchIdentity(el.dataset.hdlUid);
    if (id) { if (id.handle) el.textContent = '@' + id.handle; else if (id.name) el.textContent = id.name; }
  }
  const names = scope.querySelectorAll('[data-name-uid]');
  for (const el of names) {
    const id = await _psFetchIdentity(el.dataset.nameUid);
    if (id && id.name) el.textContent = id.name;
  }
}
window._psHydrateAvatars = _psHydrateAvatars;

// Turns "Great goal! #NPFL #PitchSide" into styled HTML with hashtags
// highlighted, matching how TikTok visually distinguishes them.
function _ffFormatCaption(text) {
  const escaped = _h(text || '');
  return escaped.replace(/(#[\w]+)/g, '<span class="ff-hashtag">$1</span>');
}

// Only worth showing "...more" when the caption is actually long enough to
// get clipped by the 2-line CSS clamp — previously this showed on every
// single post, even a two-word caption with nothing left to reveal.
function _ffCaptionNeedsMore(text) {
  return (text || '').length > 80;
}

function _ffRenderSlide(v) {
  const likeCount = (typeof formatCount === 'function') ? formatCount(v.likes || 0) : (v.likes || 0);
  const commentCount = (typeof formatCount === 'function') ? formatCount(v.comments || 0) : (v.comments || 0);
  const safeId = _h(String(v.id));
  const _isImg = (v.mediaType === 'image' || v.isImage === true);
  const posterUserId = v.userId || '';
  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  const isMe = myUid && posterUserId === myUid;
  // Your own posts always show your CURRENT profile name/handle, live from
  // memory — never the frozen value that was true when you first posted.
  // Everyone else's starts as the best snapshot we have and gets live-patched
  // by _resolveFeedIdentity() the moment their real profile loads (see
  // _ffWireNewSlides) — so nothing here is the final word for another poster.
  const _ugc = !!(v.userPost || v.playerPost);
  const posterHandle = (isMe && profileData.handle) ? ('@' + profileData.handle) : (_ugc ? '@fan' : (v.poster || '@pitchside'));
  const posterName = (isMe && profileData.name) ? profileData.name : (_ugc ? 'Fan' : (v.userName || posterHandle));
  const posterAvatarUrl = (isMe && profileData.avatarUrl) || v.posterAvatar || '';
  const alreadyFollowing = (typeof appState !== 'undefined' && appState.following) ? appState.following.includes(posterUserId) : false;

  return `
    <div class="ff-slide" data-id="${safeId}" data-video-id="${safeId}" data-uid="${_h(posterUserId)}">
      <div class="ff-header">
        <div class="ff-avatar-wrap" onclick="_ffOpenProfile('${_esc(posterUserId)}', '${_esc(posterName)}')">
          <div class="ff-avatar" id="ff-avatar-${safeId}">${posterAvatarUrl ? `<img src="${_h(posterAvatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : _h(_ffAvatarInitial(posterName))}</div>
          ${(!isMe) ? `<div class="ff-follow-badge" data-follow-uid="${_h(posterUserId)}" onclick="event.stopPropagation(); _ffQuickFollow('${_esc(posterUserId)}', this)">${alreadyFollowing ? '✓' : '+'}</div>` : ''}
        </div>
        <div class="ff-info">
          <div class="ff-poster" onclick="_ffOpenProfile('${_esc(posterUserId)}', '${_esc(posterName)}')" style="cursor:pointer;">${_h(posterName)}${(posterHandle && posterHandle !== posterName) ? ` <span style="font-weight:400;color:#6E7166;font-size:12px;">${_h(posterHandle)}</span>` : ''}</div>
          <div class="ff-caption" id="ff-cap-${safeId}">${_ffFormatCaption(v.title || '')}</div>
          ${_ffCaptionNeedsMore(v.title || '') ? `<div class="ff-caption-more" onclick="_ffOpenReadingMode('${safeId}')">...more</div>` : ''}
          ${v.music ? `<div class="ff-music">🎵 ${_h(v.music)}</div>` : ''}
        </div>
        <div class="ff-topbar" onclick="_ffOpenSearch(); event.stopPropagation();">
          <span class="ff-topbar-icon">🔍</span>
          <span class="ff-topbar-text">Find related content</span>
        </div>
        <div class="ff-topbar" onclick="event.stopPropagation(); _ffOpenMore('${safeId}');" style="margin-left:6px;">
          <span class="ff-topbar-icon" style="font-weight:800;letter-spacing:1px;">⋯</span>
        </div>
      </div>

      ${_isImg ? `<div class="ff-video-frame"><img class="ff-image" src="${_h(v.src || v.thumbnail || v.embedUrl || '')}" alt="" decoding="async"></div>` : `      <div class="ff-video-frame">
        <video class="ff-video-bg"${_ffPosterAttr(v)} loop playsinline muted preload="none"
          disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
          aria-hidden="true" tabindex="-1"></video>
        <video class="ff-video" data-video-url="${_h(_ffGetVideoSrc(v))}"${_ffPosterAttr(v)} loop playsinline preload="metadata"
          disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
          onclick="_ffHandleVideoTap(this, '${safeId}')"></video>
        <div class="ff-mute-btn" onclick="_ffToggleMute()">${_ffMuted ? '🔇' : '🔊'}</div>
      </div>`}

      <div class="ff-rail">
        <div class="ff-rail-btn" onclick="_ffLike('${safeId}', this)">
          <svg width="26" height="26" fill="#9CA79E" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          <span class="ff-rail-count like-count">${likeCount}</span>
        </div>
        <div class="ff-rail-btn" onclick="_ffComment('${safeId}')">
          <svg width="24" height="24" fill="#12160F" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg>
          <span class="ff-rail-count comment-count">${commentCount}</span>
        </div>
        <div class="ff-rail-btn" data-save-btn="${safeId}" onclick="_ffSave('${safeId}', this)">
          <svg width="22" height="22" fill="${(typeof savedHighlights !== 'undefined' && savedHighlights.has(String(v.id))) ? '#facc15' : '#12160F'}" viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg>
          <span class="ff-rail-count ff-save-label">${(typeof savedHighlights !== 'undefined' && savedHighlights.has(String(v.id))) ? 'Saved' : 'Save'}</span>
        </div>
        <div class="ff-rail-btn" onclick="_ffShare('${safeId}')">
          <svg width="24" height="24" fill="#12160F" viewBox="0 0 24 24"><path d="M18 8a3 3 0 1 0-2.83-4H15a3 3 0 0 0 .05.61L8.09 8.55a3 3 0 1 0 0 6.9l6.96 3.94A3 3 0 1 0 18 16a2.99 2.99 0 0 0-2.83 2H15l-6.96-3.94a3 3 0 0 0 0-1.12L15 9.6a2.99 2.99 0 0 0 3-1.6z"/></svg>
          <span class="ff-rail-count">Share</span>
        </div>
      </div>
    </div>`;
}

function _ffToggleCaption(videoId) {
  const el = document.getElementById(`ff-cap-${videoId}`);
  if (el) el.classList.toggle('expanded');
}

/* ── Full-screen "reading mode" for long captions (TikTok's expanded-caption view) ──
   Triggered by "...more". Video keeps playing behind it (we don't pause).
   Reuses the real comment-submission pipeline (submitComment()) rather than
   building a second one — this input actually posts, it isn't decorative. */
function _ffOpenReadingMode(videoId) {
  const overlay = document.getElementById('ff-reading-overlay');
  const body = document.getElementById('ff-reading-body');
  if (!overlay || !body) return;

  const v = (typeof VIDEOS !== 'undefined' ? VIDEOS : []).find(x => String(x.id) === String(videoId));
  if (!v) return;

  const likeCount = (typeof formatCount === 'function') ? formatCount(v.likes || 0) : (v.likes || 0);
  const commentCount = (typeof formatCount === 'function') ? formatCount(v.comments || 0) : (v.comments || 0);
  const isSaved = (typeof savedHighlights !== 'undefined') && savedHighlights.has(String(v.id));

  overlay.dataset.videoId = String(videoId);
  body.dataset.videoId = String(videoId);

  body.innerHTML = `
    <div class="ff-reading-watermark">Read the caption.</div>
    <div class="ff-reading-scroll">
      <div class="ff-reading-poster">${_h((_identityCache[v.userId] && _identityCache[v.userId].name) || v.userName || v.poster || '@pitchside')}</div>
      <div class="ff-reading-caption">${_ffFormatCaption(v.title || '')}</div>
      <div class="ff-reading-less" onclick="_ffCloseReadingMode()">less</div>
    </div>
    <div class="ff-reading-rail">
      <div class="ff-rail-btn" onclick="_ffLike('${_esc(String(v.id))}', this)">
        <svg width="26" height="26" fill="#fff" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        <span class="ff-rail-count like-count">${likeCount}</span>
      </div>
      <div class="ff-rail-btn" onclick="_ffComment('${_esc(String(v.id))}')">
        <svg width="24" height="24" fill="#fff" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg>
        <span class="ff-rail-count comment-count">${commentCount}</span>
      </div>
      <div class="ff-rail-btn" onclick="_ffSave('${_esc(String(v.id))}', this)">
        <svg width="22" height="22" fill="${isSaved ? '#facc15' : '#fff'}" viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg>
        <span class="ff-rail-count">Save</span>
      </div>
      <div class="ff-rail-btn" onclick="_ffShare('${_esc(String(v.id))}')">
        <svg width="24" height="24" fill="#fff" viewBox="0 0 24 24"><path d="M18 8a3 3 0 1 0-2.83-4H15a3 3 0 0 0 .05.61L8.09 8.55a3 3 0 1 0 0 6.9l6.96 3.94A3 3 0 1 0 18 16a2.99 2.99 0 0 0-2.83 2H15l-6.96-3.94a3 3 0 0 0 0-1.12L15 9.6a2.99 2.99 0 0 0 3-1.6z"/></svg>
        <span class="ff-rail-count">Share</span>
      </div>
    </div>`;

  overlay.classList.add('open');
}

function _ffCloseReadingMode() {
  const overlay = document.getElementById('ff-reading-overlay');
  if (overlay) overlay.classList.remove('open');
}

// Posts a real comment via the app's existing submitComment() pipeline —
// no duplicate comment system, just a different input box feeding the same one.
function _ffSubmitReadingComment() {
  const readingInput = document.getElementById('ff-reading-comment-input');
  const hiddenInput = document.getElementById('comment-input');
  if (!readingInput || !hiddenInput) return;

  const overlay = document.getElementById('ff-reading-overlay');
  const videoId = overlay ? overlay.dataset.videoId : null;
  if (!videoId) return;

  currentVideoId = videoId;
  window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)
  hiddenInput.value = readingInput.value;
  try {
    const result = submitComment();
    if (result && typeof result.then === 'function') {
      result.then(() => { readingInput.value = ''; });
    } else {
      readingInput.value = '';
    }
  } catch (e) { console.warn('[FanFeed] reading-mode comment failed', e); }
}


let _ffCurrentVisibleIdx = 0;

function setupFanFeedObserver() {
  if (_ffObserver) _ffObserver.disconnect();
  const slides = Array.from(document.querySelectorAll('#fanfeed-slides .ff-slide'));

  _ffObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target.querySelector('video.ff-video');
      const videoBg = entry.target.querySelector('video.ff-video-bg');
      if (!video) {
        if (entry.target.classList.contains('ff-page-loader')) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) _ffLoadNextPage();
          return;
        }
        // photo post: nothing to play — just track position, and move on after 5s if auto-swipe is on
        clearTimeout(entry.target._ffImgT);
        if (entry.target.querySelector('img.ff-image') && entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          const pidx = slides.indexOf(entry.target);
          _ffCurrentVisibleIdx = pidx;
          if (psPrefs.get('autoSwipe')) entry.target._ffImgT = setTimeout(() => _ffAutoAdvance(entry.target), 5000);
          if (pidx >= slides.length - 2) _ffExtendFeedLoop();
        }
        return;
      }
      const idx = slides.indexOf(entry.target);

      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        _ffCurrentVisibleIdx = idx;
        const myToken = (video._ffPlayToken = (video._ffPlayToken || 0) + 1);

        video.muted = _ffMuted;
        // A slide this far away may have had its player fully torn down
        // (see the release step below) — reattach if so, same as a fresh load.
        if (!video._hlsInstance && video.dataset.videoUrl) _ffAttachVideoSource(video, video.dataset.videoUrl);
        if (video._hlsInstance) video._hlsInstance.startLoad();
        if (videoBg) {
          videoBg.currentTime = video.currentTime;
          if (videoBg._hlsInstance) videoBg._hlsInstance.startLoad();
          videoBg.play().catch(() => {});
        }
        const playPromise = video.play();
        if (playPromise) {
          playPromise.catch((err) => {
            if (video._ffPlayToken !== myToken) return;
            if (err && err.name === 'NotAllowedError') {
              if (!_ffMuted) {
                _ffMuted = true;
                document.querySelectorAll('.ff-mute-btn').forEach(b => b.textContent = '🔇');
                if (typeof showToast === 'function') showToast('Tap the video for sound 🔊');
              }
              video.muted = true;
              video.play().catch(() => {});
            } else {
              video.muted = _ffMuted;
              video.play().catch(() => {});
            }
          });
        }
        if (idx >= slides.length - 2) _ffExtendFeedLoop();

        // The next slide is warmed from _ffBindSlideVideo once THIS one is playing.
      } else {
        video._ffPlayToken = (video._ffPlayToken || 0) + 1;
        video.pause();
        video.currentTime = 0;
        if (videoBg) { videoBg.pause(); videoBg.currentTime = 0; }

        const distance = Math.abs(idx - _ffCurrentVisibleIdx);
        if (distance > 1) {
          // Far enough away that you won't swipe back to it soon — fully
          // release its memory instead of just pausing. This is the actual
          // fix for the phone-wide hang: every paused-but-not-released video
          // was still holding its buffered data and decoder alive, and on an
          // endless feed that adds up until the device itself runs out of
          // memory. Reattached automatically (above) if you do scroll back.
          _ffReleaseVideoMemory(video);
          if (videoBg) _ffReleaseVideoMemory(videoBg);
        } else if (video._hlsInstance) {
          // Still nearby (likely to be swiped back to) — just stop fetching
          // more data rather than fully tearing down the player.
          video._hlsInstance.stopLoad();
          if (videoBg && videoBg._hlsInstance) videoBg._hlsInstance.stopLoad();
        }
      }
    });
  }, { threshold: [0, 0.6, 1] });

  slides.forEach(slide => _ffObserver.observe(slide));
}

// Fully tears down a video's player and buffered data so the browser can
// actually free that memory — not just pausing it. Safe to call repeatedly;
// re-attaches automatically next time this slide scrolls back into range.
function _ffReleaseVideoMemory(videoEl) {
  if (!videoEl) return;
  if (videoEl._hlsInstance) {
    try { videoEl._hlsInstance.destroy(); } catch (e) {}
    videoEl._hlsInstance = null;
  }
  videoEl.removeAttribute('src');
  videoEl.load(); // tells the browser to actually drop the buffered data
  delete videoEl.dataset.srcWired; // lets _ffAttachVideoSource reattach cleanly later
  videoEl._hlsRetries = 0;
  const slide = videoEl.closest('.ff-slide');
  const overlay = slide && slide.querySelector('.ff-retry-overlay');
  if (overlay) overlay.remove();
}

// Appends another full pass of the same posts so swiping never runs out —
// a real infinite loop rather than a list with a visible end.
let _ffExtending = false;
let _ffHasShownCaughtUp = false;

// Simple Fisher-Yates shuffle — used so each lap through the loop isn't in
// the exact same order as before, making the repeat less obvious/jarring.
function _ffShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function _ffPaginationSlide(kind, message) {
  const controls = kind === 'loading'
    ? '<div class="ff-two-dots" aria-label="Loading more videos"><i></i><i></i></div>'
    : kind === 'error'
      ? `<button class="ff-page-retry" onclick="_ffRetryFeedPage()">Try again</button>`
      : '';
  return `<div class="ff-slide ff-page-loader" data-page-state="${kind}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#050805;color:#fff;text-align:center;padding:28px;">
    ${controls}<div class="ff-page-message">${message}</div></div>`;
}

function _ffAppendPageLoader() {
  const slidesEl = document.getElementById('fanfeed-slides');
  if (slidesEl && !slidesEl.querySelector('.ff-page-loader')) {
    slidesEl.insertAdjacentHTML('beforeend', _ffPaginationSlide('loading', 'Loading more videos'));
    _ffWireNewSlides();
  }
}

async function _ffLoadNextPage() {
  if (window._ffPageRequestPending || window._ffFeedEnded || typeof window._ffMorePageLoader !== 'function') return;
  window._ffPageRequestPending = true;
  const loader = document.querySelector('#fanfeed-slides .ff-page-loader');
  if (loader) { loader.dataset.pageState = 'loading'; loader.innerHTML = '<div class="ff-two-dots" aria-label="Loading more videos"><i></i><i></i></div><div class="ff-page-message">Loading more videos</div>'; }
  try {
    let result, usable = [];
    do {
      result = await window._ffMorePageLoader();
      usable = (result.items || []).filter(v => v && !v.playerPost && !_psHiddenPosts().includes(String(v.id)) && !(appState.blockedUsers || []).includes(v.userId || v.uid) && ((v.mediaType === 'image' || v.isImage) ? !!(v.src || v.thumbnail || v.embedUrl) : !!_ffGetVideoSrc(v)));
    } while (!usable.length && result.hasMore);

    if (usable.length) {
      _ffCurrentPosts = [..._ffCurrentPosts, ...usable];
      const slidesEl = document.getElementById('fanfeed-slides');
      if (loader) loader.remove();
      if (slidesEl) slidesEl.insertAdjacentHTML('beforeend', usable.map(v => _ffRenderSlide(v)).join(''));
      usable.forEach(v => _ffSubscribeMetrics(v.id));
      _ffWireNewSlides();
      _ffSyncFollowBadges();
      if (!result.hasMore) {
        window._ffFeedEnded = true;
        const finalSlides = document.getElementById('fanfeed-slides');
        if (finalSlides) finalSlides.insertAdjacentHTML('beforeend', _ffPaginationSlide('end', window._ffMyVideosMode ? "You've reached the end of your videos" : "You're all caught up — no more fan videos"));
        _ffWireNewSlides();
      }
    } else {
      window._ffFeedEnded = true;
      if (loader) {
        loader.classList.remove('ff-page-loader');
        loader.dataset.pageState = 'end';
        loader.innerHTML = `<div class="ff-page-message">${window._ffMyVideosMode ? "You've reached the end of your videos" : "You're all caught up — no more fan videos"}</div>`;
      }
    }
  } catch (error) {
    console.error('[FanFeed] next page failed:', error);
    const currentLoader = document.querySelector('#fanfeed-slides .ff-page-loader');
    if (currentLoader) {
      currentLoader.dataset.pageState = 'error';
      currentLoader.innerHTML = '<div class="ff-page-message">Your connection is slow. Tap to retry.</div><button class="ff-page-retry" onclick="_ffRetryFeedPage()">Try again</button>';
    }
  } finally {
    window._ffPageRequestPending = false;
  }
}

function _ffRetryFeedPage() { _ffLoadNextPage(); }

function _ffExtendFeedLoop() {
  if (_ffExtending || window._ffFeedEnded) return;
  _ffExtending = true;
  _ffAppendPageLoader();
  setTimeout(() => { _ffExtending = false; }, 200);
}

function _ffToggleMute() {
  _ffMuted = !_ffMuted;
  // Only the foreground (real) video's audio matters — the background layer
  // is a purely decorative blurred duplicate and must always stay muted.
  document.querySelectorAll('#fanfeed-slides video.ff-video').forEach(v => v.muted = _ffMuted);
  document.querySelectorAll('.ff-mute-btn').forEach(b => b.textContent = _ffMuted ? '🔇' : '🔊');
}

async function _ffLike(videoId, el) {
  if (!psRequireLogin('Sign in to like videos')) return;
  const uid = window._psCurrentUser.uid;
  _ffMarkLiked(videoId, el); // optimistic — reverted below if the save actually fails
  try {
    await likeVideo(videoId, uid);
  } catch (e) {
    console.error('[FanFeed] like failed:', e);
    if (el) {
      const svg = el.querySelector('svg');
      if (svg) svg.setAttribute('fill', '#9CA79E');
    }
    if (typeof showToast === 'function') showToast("Couldn't save your like. Please try again.");
  }
}

// Shared by both the rail heart tap AND the double-tap-on-video gesture,
// so the heart icon actually reflects "you liked this" either way.
function _ffMarkLiked(videoId, el) {
  if (!el) {
    const slide = document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(String(videoId))}"]`);
    el = slide ? slide.querySelector('.ff-rail-btn') : null; // first rail button is always like
  }
  if (!el) return;
  const svg = el.querySelector('svg');
  if (svg) svg.setAttribute('fill', '#1E9E56');
  el.style.transform = 'scale(1.25)';
  setTimeout(() => { el.style.transform = 'scale(1)'; }, 150);
}

function _ffComment(videoId) {
  currentVideoId = videoId;
  window.currentVideoId = currentVideoId; // mirror for lazy-loaded modules (see match-detail.js header comment)
  try { if (typeof openComments === 'function') openComments(); } catch (e) {}
}

/* ═══════════════════════════════════════════
   BOTTOM SHEETS, SHARE, MORE MENU, SAVE
═══════════════════════════════════════════ */
let _psSheetActions = [];
function _psOpenSheet(rows, title) {
  let backdrop = document.getElementById('ps-sheet-backdrop');
  let sheet = document.getElementById('ps-sheet');
  if (!sheet) {
    backdrop = document.createElement('div');
    backdrop.id = 'ps-sheet-backdrop';
    backdrop.className = 'ps-sheet-backdrop';
    backdrop.onclick = _psCloseSheet;
    document.body.appendChild(backdrop);
    sheet = document.createElement('div');
    sheet.id = 'ps-sheet';
    sheet.className = 'ps-sheet';
    document.body.appendChild(sheet);
  }
  _psSheetActions = rows.map(r => r.action || null);
  sheet.innerHTML =
    '<div class="ps-sheet-grab"></div>' +
    (title ? `<div class="ps-sheet-title">${_h(title)}</div>` : '') +
    rows.map((r, i) => r.divider
      ? '<div class="ps-sheet-div"></div>'
      : `<div class="ps-sheet-row${r.danger ? ' danger' : ''}" onclick="_psSheetRun(${i})"><span class="ps-sheet-ico">${r.icon || ''}</span><span>${_h(r.label)}${r.hint ? `<small>${_h(r.hint)}</small>` : ''}</span></div>`
    ).join('') +
    '<div class="ps-sheet-row ps-sheet-cancel" onclick="_psCloseSheet()">Cancel</div>';
  backdrop.classList.add('open');
  sheet.classList.add('open');
}
function _psCloseSheet() {
  const s = document.getElementById('ps-sheet'), b = document.getElementById('ps-sheet-backdrop');
  if (s) s.classList.remove('open');
  if (b) b.classList.remove('open');
}
function _psSheetRun(i) {
  const fn = _psSheetActions[i];
  _psCloseSheet();
  if (fn) setTimeout(fn, 0);
}
window._psOpenSheet = _psOpenSheet;
window._psCloseSheet = _psCloseSheet;

function _psVideoById(id) {
  return (typeof VIDEOS !== 'undefined' ? VIDEOS : []).find(x => String(x.id) === String(id)) || null;
}
function _psWho(uid, fallback) {
  const id = (typeof _identityCache !== 'undefined') ? _identityCache[uid] : null;
  if (id && id.handle) return '@' + id.handle;
  if (id && id.name) return id.name;
  return fallback || 'this user';
}
function _psHiddenPosts() {
  try { return JSON.parse(localStorage.getItem('ps_hidden_posts') || '[]'); } catch (e) { return []; }
}
function _psReportFlow(contentType, contentId, targetUserId) {
  const reasons = ['Spam', 'Abusive or hateful', 'Inappropriate content', 'Something else'];
  _psOpenSheet(reasons.map(r => ({
    icon: '🚩', label: r,
    action: () => _loadModerationModule().then(mod => mod._reportContent(contentType, contentId, targetUserId, r))
  })), 'Why are you reporting this?');
}
function _psBlockFlow(uid, name) {
  if (!uid) return;
  if (!window.confirm(`Block ${name || 'this user'}? You won't see their posts or comments.`)) return;
  _loadModerationModule().then(mod => mod._blockUser(uid, name));
}
window._psReportFlow = _psReportFlow;
window._psBlockFlow = _psBlockFlow;

/* ── Save: persisted per user, shared with the Highlights Saved list ── */
function _psSaveUIRefresh(videoId) {
  const id = String(videoId);
  const saved = savedHighlights.has(id);
  document.querySelectorAll('[data-save-btn]').forEach(b => {
    if (b.dataset.saveBtn !== id) return;
    const svg = b.querySelector('svg');
    if (svg) svg.setAttribute('fill', saved ? '#facc15' : '#12160F');
    const l = b.querySelector('.ff-save-label');
    if (l) l.textContent = saved ? 'Saved' : 'Save';
  });
  if (typeof _watchRefreshButtons === 'function') _watchRefreshButtons();
  const lbl = document.getElementById('tt-save-label');
  if (lbl && typeof currentVideoId !== 'undefined' && String(currentVideoId) === id) lbl.textContent = saved ? 'Saved ✓' : 'Save';
  try { renderSavedPanel(); } catch (e) {}
}
async function toggleSaveVideo(videoIdRaw) {
  const videoId = String(videoIdRaw);
  const uid = window._psCurrentUser && window._psCurrentUser.uid;
  if (!uid) { psRequireLogin('Sign in to save videos'); return false; }
  const { db, doc, setDoc, deleteDoc, serverTimestamp } = window._psFs || {};
  if (!db) { showToast('Still connecting. Try again in a moment.'); return false; }
  try { await _hlLoadUser(); } catch (e) {}
  const was = savedHighlights.has(String(videoId));
  if (was) savedHighlights.delete(videoId); else savedHighlights.add(videoId);
  _psSaveUIRefresh(videoId);
  try {
    const ref = doc(db, 'userInteractions', `${uid}_save_${videoId}`);
    if (was) await deleteDoc(ref);
    else await setDoc(ref, { userId: uid, type: 'save', targetId: videoId, timestamp: serverTimestamp() });
    showToast(was ? 'Removed from saved' : 'Saved');
    return !was;
  } catch (e) {
    console.error('[Save] failed:', e);
    if (was) savedHighlights.add(videoId); else savedHighlights.delete(videoId);
    _psSaveUIRefresh(videoId);
    showToast('Could not save. Check your connection and try again.');
    return was;
  }
}
async function _ffSave(videoId, el) {
  if (el) { el.style.transform = 'scale(1.2)'; setTimeout(() => { el.style.transform = 'scale(1)'; }, 150); }
  await toggleSaveVideo(videoId);
}

/* ── Share sheet ── */
function _psShareUrl(id) { return `${location.origin}${location.pathname}?v=${encodeURIComponent(String(id))}`; }
async function _psCopy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); showToast(okMsg || 'Copied'); }
  catch (e) { window.prompt('Copy this', text); }
}
function _psCountShare(id) {
  try {
    const { db, doc, setDoc, increment } = window._psFs || {};
    if (db && window._psCurrentUser) setDoc(doc(db, 'videoMetrics', String(id)), { shares: increment(1) }, { merge: true }).catch(() => {});
  } catch (e) {}
}
function _psOpenShareSheet(videoId) {
  const v = _psVideoById(videoId);
  const title = _decodeEntities((v && v.title) || 'Check this out');
  const url = _psShareUrl(videoId);
  const text = `${title} on PitchSide`;
  const enc = encodeURIComponent;
  const open = (u) => { window.open(u, '_blank', 'noopener'); _psCountShare(videoId); };
  const rows = [
    { icon: '🔗', label: 'Copy link', action: () => { _psCopy(url, 'Link copied'); _psCountShare(videoId); } },
    { icon: '💬', label: 'WhatsApp', action: () => open(`https://wa.me/?text=${enc(text + ' ' + url)}`) },
    { icon: '📘', label: 'Facebook', action: () => open(`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`) },
    { icon: '𝕏', label: 'X', action: () => open(`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`) },
    { icon: '✈️', label: 'Telegram', action: () => open(`https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`) },
    { icon: '✉️', label: 'Email', action: () => { location.href = `mailto:?subject=${enc(title)}&body=${enc(text + '\n' + url)}`; _psCountShare(videoId); } },
    { icon: '📱', label: 'SMS', action: () => { location.href = `sms:?&body=${enc(text + ' ' + url)}`; _psCountShare(videoId); } }
  ];
  if (navigator.share) {
    rows.push({ icon: '⋯', label: 'More options…', action: async () => {
      try { await navigator.share({ title, text, url }); _psCountShare(videoId); } catch (e) {}
    } });
  }
  _psOpenSheet(rows, 'Share');
}
function _ffShare(videoId) { _psOpenShareSheet(videoId); }

/* ── Fan post "more" menu ── */
let _ffRate = 1;
function _ffSetSpeed(rate) {
  _ffRate = rate;
  document.querySelectorAll('#fanfeed-slides video.ff-video').forEach(v => { try { v.playbackRate = rate; } catch (e) {} });
  showToast(rate === 1 ? 'Normal speed' : `Speed ${rate}x`);
}
function _ffOpenSpeedSheet() {
  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
  _psOpenSheet(speeds.map(s => ({
    icon: _ffRate === s ? '✓' : '', label: s === 1 ? 'Normal' : `${s}x`, action: () => _ffSetSpeed(s)
  })), 'Playback speed');
}
function _ffDownloadable(v) {
  const url = _ffGetVideoSrc(v);
  return !!url && !url.includes('.m3u8') && v.allowDownload !== false;
}
async function _ffDownload(videoId) {
  const v = _psVideoById(videoId);
  const url = v && _ffGetVideoSrc(v);
  if (!url || url.includes('.m3u8')) { showToast('Download is not available for this video'); return; }
  showToast('Downloading…');
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pitchside-${videoId}.mp4`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    showToast('Saved to your device');
  } catch (e) {
    console.warn('[Download] direct download failed:', e);
    window.open(url, '_blank', 'noopener');
    showToast('Opened the video. Use your browser menu to save it.');
  }
}
function _ffNotInterested(videoId) {
  const id = String(videoId);
  try {
    const list = _psHiddenPosts();
    if (!list.includes(id)) { list.push(id); localStorage.setItem('ps_hidden_posts', JSON.stringify(list.slice(-300))); }
  } catch (e) {}
  const slide = document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(id)}"]`);
  const next = slide && (slide.nextElementSibling || slide.previousElementSibling);
  if (slide) {
    slide.querySelectorAll('video').forEach(vv => { try { vv.pause(); } catch (e) {} _ffReleaseVideoMemory(vv); });
    slide.remove();
  }
  if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else if (typeof closeFanFeedOverlay === 'function') closeFanFeedOverlay();
  showToast("Got it. We'll show fewer posts like this.");
}
async function _ffDeletePost(videoId) {
  if (!window.confirm('Delete this post? This cannot be undone.')) return;
  const { db, doc, deleteDoc } = window._psFs || {};
  if (!db) { showToast('Not connected. Try again.'); return; }
  try {
    const _pv = _psVideoById(videoId);
    const realId = (_pv && _pv.firestoreId) || String(videoId).replace(/^fs_/, '');
    await deleteDoc(doc(db, 'posts', realId));
    if (_psMyPostCount !== null) _psMyPostCount = Math.max(0, _psMyPostCount - 1);
    try { updateProfileStats(); _psRefreshMyVideoCount(); } catch (e) {}
    const i = VIDEOS.findIndex(x => String(x.id) === String(videoId));
    if (i > -1) VIDEOS.splice(i, 1);
    const slide = document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(String(videoId))}"]`);
    const next = slide && (slide.nextElementSibling || slide.previousElementSibling);
    if (slide) { slide.querySelectorAll('video').forEach(vv => { try { vv.pause(); } catch (e) {} _ffReleaseVideoMemory(vv); }); slide.remove(); }
    if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (typeof closeFanFeedOverlay === 'function') closeFanFeedOverlay();
    showToast('Post deleted');
  } catch (e) {
    console.error('[Delete post] failed:', e);
    showToast('Could not delete. Check your connection and try again.');
  }
}
async function _ffFollowById(uid) {
  const myUid = window._psCurrentUser && window._psCurrentUser.uid;
  if (!myUid) { psRequireLogin('Sign in to follow users'); return; }
  let now = (appState.following || []).includes(uid);
  try { const r = await toggleFollowUser(myUid, uid); if (typeof r === 'boolean') now = r; } catch (e) { console.warn('[Follow] failed', e); }
  try { _ffSyncFollowBadges(); } catch (e) {}
  showToast(now ? `Following ${_psWho(uid, 'user')}` : `Unfollowed ${_psWho(uid, 'user')}`);
}
function _ffOpenMore(videoId) {
  const v = _psVideoById(videoId);
  if (!v) return;
  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  const ownerId = v.userId || v.uid || '';
  const isMe = !!(myUid && ownerId === myUid);
  const saved = savedHighlights.has(String(videoId));
  const following = (appState.following || []).includes(ownerId);
  const who = _psWho(ownerId, 'this user');
  const rows = [
    { icon: '🔖', label: saved ? 'Remove from saved' : 'Save', action: () => toggleSaveVideo(videoId) }
  ];
  if (!isMe && ownerId) rows.push({ icon: following ? '✓' : '➕', label: following ? `Unfollow ${who}` : `Follow ${who}`, action: () => _ffFollowById(ownerId) });
  rows.push({ icon: '🔗', label: 'Copy link', action: () => _psCopy(_psShareUrl(videoId), 'Link copied') });
  rows.push({ icon: '📤', label: 'Share', action: () => _psOpenShareSheet(videoId) });
  rows.push({ icon: '⏩', label: 'Playback speed', hint: _ffRate === 1 ? 'Normal' : `${_ffRate}x`, action: () => _ffOpenSpeedSheet() });
  if (_ffDownloadable(v)) rows.push({ icon: '⬇️', label: 'Download video', action: () => _ffDownload(videoId) });
  rows.push({ divider: true });
  if (isMe) {
    rows.push({ icon: '🗑️', label: 'Delete post', danger: true, action: () => _ffDeletePost(videoId) });
  } else {
    rows.push({ icon: '🙈', label: 'Not interested', action: () => _ffNotInterested(videoId) });
    rows.push({ icon: '🚩', label: 'Report', danger: true, action: () => _psReportFlow('video', videoId, ownerId) });
    if (ownerId) rows.push({ icon: '🚫', label: `Block ${who}`, danger: true, action: () => _psBlockFlow(ownerId, who) });
  }
  _psOpenSheet(rows);
}

/* ── Profile preview overlay (tap avatar/poster, or swipe left on a slide) ──
   Full profile: bio/links/highlights, personal details, mutual friends,
   and Posts/Videos/Photos tabs — not just a bare grid. */
async function _ffOpenProfile(userId, posterName) {
  const overlay = document.getElementById('ff-profile-overlay');
  const body = document.getElementById('ff-profile-body');
  if (!overlay || !body) return;

  overlay.classList.add('open');
  body.innerHTML = '<div style="padding:70px 20px;text-align:center;color:rgba(255,255,255,.5);">Loading profile…</div>';

  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  const isMe = !!(myUid && userId === myUid);
  let following = (typeof appState !== 'undefined' && appState.following) ? appState.following.includes(userId) : false;
  let theirVideos = (typeof VIDEOS !== 'undefined' ? VIDEOS : []).filter(v => (v.userId === userId || v.uid === userId));
  try {
    const { collection: _c2, query: _q2, where: _w2, limit: _l2, getDocs: _gd2, db: _db2 } = window._psFs || {};
    if (_db2) {
      const ps = await _gd2(_q2(_c2(_db2, 'posts'), _w2('userId', '==', userId), _l2(60)));
      const fetched = ps.docs.map(_psPostDocToVideo);
      if (!window._hlVideoMap) window._hlVideoMap = {};
      fetched.forEach(v => {
        window._hlVideoMap[String(v.id)] = v;
        if (!VIDEOS.find(x => String(x.id) === String(v.id))) VIDEOS.push(v);
      });
      fetched.sort((a, b) => (b._ts || 0) - (a._ts || 0));
      theirVideos = fetched;
      if (typeof _psMyPostCount !== 'undefined' && isMe) _psMyPostCount = fetched.length >= 60 ? _psMyPostCount : fetched.length;
    }
  } catch (e) { console.warn('[FanFeed] profile posts fetch failed:', e); }

  // ── Real profile fields: mine are already in memory; someone else's need
  // a Firestore read of their users/{uid} doc. ──
  let pd = null;
  const { doc, getDoc, db } = window._psFs || {};
  if (doc && getDoc && db) {
    try {
      const snap = await getDoc(doc(db, 'users', userId));
      if (snap.exists()) pd = snap.data();
    } catch (e) { console.warn('[FanFeed] profile fetch failed:', e); }
  }
  if (isMe && pd) {   // keep my in-memory profile in step with what is saved
    if (pd.handle) profileData.handle = pd.handle;
    if (pd.avatarUrl) profileData.avatarUrl = pd.avatarUrl;
    if (pd.name) profileData.name = pd.name;
    if (typeof pd.bio === 'string') profileData.bio = pd.bio;
  }

  // Followers/following live in userFollowing/{uid}, NOT on the users doc, which is why
  // other people's profiles always showed 0 and 0.
  let followDoc = null;
  if (!isMe && doc && getDoc && db) {
    try {
      const fsnap = await getDoc(doc(db, 'userFollowing', userId));
      if (fsnap.exists()) followDoc = fsnap.data();
    } catch (e) { console.warn('[FanFeed] follow counts fetch failed:', e); }
  }
  let _followerIds = null, _followerCount = null;
  if (doc && db) {
    try {
      const { collection: _c, query: _q, where: _w, limit: _l, getDocs: _gd, getCountFromServer: _gc } = window._psFs;
      const fq = _q(_c(db, 'userFollowing'), _w('following', 'array-contains', userId));
      const [ids, cnt] = await Promise.all([
        _gd(_q(fq, _l(200))).then(s => s.docs.map(d => d.id)),
        _gc ? _gc(fq).then(s => s.data().count).catch(() => null) : Promise.resolve(null)
      ]);
      _followerIds = ids; _followerCount = (cnt !== null ? cnt : ids.length);
    } catch (e) { console.warn('[FanFeed] followers fetch failed:', e); }
  }
  if (!isMe && _followerIds && myUid) following = _followerIds.includes(myUid);

  // Never fall back to the name frozen on the post (it can be email-derived).
  const displayName = isMe ? profileData.name : ((pd && (pd.name || pd.username)) || 'PitchSide Fan');
  const handle       = isMe ? profileData.handle : (pd && pd.handle) || '';
  const bio          = isMe ? (profileData.bio || '') : (pd && pd.bio) || '';
  const links        = isMe ? (profileData.links || []) : (pd && pd.links) || [];
  const myTeamsArr    = isMe ? Array.from(selectedTeams) : ((pd && pd.myTeams) || []);
  const myLeaguesArr  = isMe ? Array.from(selectedLeagues) : ((pd && pd.myLeagues) || []);
  const followersArr = (isMe ? appState.followers : _followerIds) || [];
  const followingArr = (isMe ? appState.following : ((followDoc && followDoc.following) || (pd && pd.following))) || [];
  const pinnedIds    = ((isMe ? profileData.pinnedPostIds : pd && pd.pinnedPostIds) || []).map(String);
  const createdAt    = isMe ? profileData.createdAt : (pd && pd.createdAt);
  const avatarUrl    = isMe ? profileData.avatarUrl : (pd && pd.avatarUrl) || null;
  const initials     = _wrInitials(displayName);

  // ── Mutual followers ("friends") — cap fetches to keep this cheap ──
  const mutualIds = followersArr.filter(id => followingArr.includes(id)).slice(0, 8);
  let friends = [];
  if (doc && getDoc && db && mutualIds.length) {
    try {
      friends = await Promise.all(mutualIds.map(async (fid) => {
        try {
          const s = await getDoc(doc(db, 'users', fid));
          return s.exists() ? { id: fid, name: s.data().name || s.data().username || 'Fan', avatarUrl: s.data().avatarUrl || null } : { id: fid, name: 'Fan', avatarUrl: null };
        } catch (e) { return { id: fid, name: 'Fan', avatarUrl: null }; }
      }));
    } catch (e) { console.warn('[FanFeed] friends fetch failed:', e); }
  }

  window._ffProfileVideos = theirVideos;
  window._ffProfileUserId = userId;
  window._ffProfileTab = 'posts';

  const pinnedVideos = theirVideos.filter(v => pinnedIds.includes(String(v.id)));

  body.innerHTML = `
    <div class="ffp-hdr">
      <div class="ffp-avatar">${avatarUrl ? `<img src="${_h(avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : _h(initials)}</div>
      <div>
        <div class="ffp-name">${_h(displayName)}${handle ? ` <span class="ffp-handle">@${_h(handle)}</span>` : ''}</div>
        <div class="ffp-stats">
          <span><b>${theirVideos.length}</b> posts</span>
          <span><b id="ffp-followers-count">${_followerCount !== null ? _followerCount : followersArr.length}</b> followers</span>
          <span><b>${followingArr.length}</b> following</span>
        </div>
      </div>
      ${isMe ? '' : `<button class="ffp-follow-btn ${following ? 'following' : ''}" id="ffp-follow-btn" onclick="_ffToggleFollowFromProfile('${_esc(userId)}')">${following ? 'Following' : '+ Follow'}</button>
      <button class="ffp-more-btn" onclick="_showModerationSheet({contentType:'user', contentId:'${_esc(userId)}', targetUserId:'${_esc(userId)}', targetUserName:'${_esc(displayName)}'})">⋯</button>`}
    </div>

    ${bio ? `<div class="ffp-bio">${_h(bio)}</div>` : ''}

    ${links.length ? `<div class="ffp-links">
      ${links.map(l => _safeUrl(l && l.url) ? `<a href="${_h(_safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="ffp-link">🔗 ${_h(l.label || l.url)}</a>` : '').join('')}
    </div>` : ''}

    ${pinnedVideos.length ? `
    <div class="ffp-section-label">Highlights</div>
    <div class="ffp-highlights">
      ${pinnedVideos.map(v => `
        <div class="ffp-highlight" onclick="_ffJumpToSlide('${_esc(String(v.id))}')">
          <div class="ffp-highlight-thumb"><img src="${_h(v.thumbnail || '')}" onerror="this.style.display='none'"></div>
          <div class="ffp-highlight-label">${_h((v.title || 'Post').slice(0, 14))}</div>
        </div>`).join('')}
    </div>` : ''}

    <div class="ffp-section-label">Details</div>
    <div class="ffp-details">
      ${myTeamsArr.length ? `<div class="ffp-detail-row">⚽ Supports <b>${myTeamsArr.map(_esc).join(', ')}</b></div>` : ''}
      ${myLeaguesArr.length ? `<div class="ffp-detail-row">🏆 Follows <b>${myLeaguesArr.map(_esc).join(', ')}</b></div>` : ''}
      ${createdAt ? `<div class="ffp-detail-row">📅 Joined ${_h(_ffFormatJoinDate(createdAt))}</div>` : ''}
      ${!myTeamsArr.length && !myLeaguesArr.length && !createdAt ? `<div class="ffp-detail-row" style="color:rgba(255,255,255,.4);">No details yet</div>` : ''}
    </div>

    ${friends.length ? `
    <div class="ffp-section-label">Friends</div>
    <div class="ffp-friends">
      ${friends.map(f => `
        <div class="ffp-friend" onclick="_ffOpenProfile('${_esc(f.id)}', '${_esc(f.name)}')">
          <div class="ffp-friend-avatar">${f.avatarUrl ? `<img src="${_h(f.avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : _h(_wrInitials(f.name))}</div>
          <div class="ffp-friend-name">${_h(f.name.split(' ')[0])}</div>
        </div>`).join('')}
    </div>` : ''}

    <div class="ffp-tabs">
      <div class="ffp-tab active" data-tab="posts" onclick="_ffSwitchProfileTab('posts')">Posts</div>
      <div class="ffp-tab" data-tab="videos" onclick="_ffSwitchProfileTab('videos')">Videos</div>
      <div class="ffp-tab" data-tab="photos" onclick="_ffSwitchProfileTab('photos')">Photos</div>
    </div>
    <div class="ffp-grid" id="ffp-tab-grid">${_ffRenderProfileGrid(theirVideos, isMe, pinnedIds)}</div>`;
}

function _ffFilterByTab(videos, tab) {
  if (tab === 'videos') return videos.filter(v => v.mediaType !== 'image');
  if (tab === 'photos') return videos.filter(v => v.mediaType === 'image');
  return videos;
}

function _ffRenderProfileGrid(videos, isMe, pinnedIds) {
  if (!videos.length) return '<div style="padding:30px;color:rgba(255,255,255,.5);grid-column:1/-1;text-align:center;">No posts yet</div>';
  return videos.map(v => `
    <div class="ffp-grid-item" onclick="_ffJumpToSlide('${_esc(String(v.id))}')">
      <img src="${_h(v.thumbnail || '')}" onerror="this.style.display='none'">
      ${isMe ? `<div class="ffp-pin-btn ${pinnedIds.includes(String(v.id)) ? 'pinned' : ''}" onclick="event.stopPropagation(); _ffTogglePin('${_esc(String(v.id))}')">📌</div>` : ''}
    </div>`).join('');
}

function _ffSwitchProfileTab(tab) {
  window._ffProfileTab = tab;
  document.querySelectorAll('.ffp-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  const grid = document.getElementById('ffp-tab-grid');
  if (!grid) return;
  const videos = window._ffProfileVideos || [];
  const isMe = !!(window._psCurrentUser && window._ffProfileUserId === window._psCurrentUser.uid);
  const pinnedIds = (profileData.pinnedPostIds || []).map(String);
  grid.innerHTML = _ffRenderProfileGrid(_ffFilterByTab(videos, tab), isMe, pinnedIds);
}

// Pin/unpin one of your own posts as a "Highlight" — capped at 5, mirroring
// Instagram-style highlight reels since this app doesn't have Stories yet.
async function _ffTogglePin(videoId) {
  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  if (!myUid) { psRequireLogin('Sign in to pin highlights'); return; }
  const { doc, setDoc, db, arrayUnion, arrayRemove } = window._psFs || {};
  const id = String(videoId);
  const pinned = (profileData.pinnedPostIds || []).includes(id);
  if (!pinned && (profileData.pinnedPostIds || []).length >= 5) {
    showToast('You can pin up to 5 highlights');
    return;
  }
  profileData.pinnedPostIds = pinned
    ? (profileData.pinnedPostIds || []).filter(x => x !== id)
    : [...(profileData.pinnedPostIds || []), id];
  if (doc && setDoc && db) {
    try {
      await setDoc(doc(db, 'users', myUid), {
        pinnedPostIds: pinned ? arrayRemove(id) : arrayUnion(id)
      }, { merge: true });
    } catch (e) { console.warn('[Profile] pin toggle failed:', e); }
  }
  showToast(pinned ? 'Removed from Highlights' : 'Added to Highlights ✓');
  _ffOpenProfile(myUid, profileData.name);
}

function _ffFormatJoinDate(ts) {
  try {
    const d = ts && ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  } catch (e) { return ''; }
}

function _ffCloseProfile() {
  const overlay = document.getElementById('ff-profile-overlay');
  if (overlay) overlay.classList.remove('open');
}

/* ── Generic Report/Block sheet — reusable from a video, a comment, or a
   profile. Two steps: pick an action, then (for report) pick a reason.
   Reports go to a `reports` collection for manual review — no auto-hide,
   since that's trivially abused by coordinated false-reporting. ── */

/* ── Client-side rate limiting ──────────────────────────────────────
   Honest about what this is: a client-side cooldown stops accidental
   double-taps and naive scripted spam using the app's own JS — it does
   NOT stop a determined attacker calling Firestore directly, since
   client code can always be bypassed. For that, the write itself needs
   a server-side check. We do that for comments below (the highest-
   frequency abuse vector) using a get()-based minimum-gap rule — see
   the videoComments rule in the reference block. Posts/follows/reports
   only have this client-side guard for now; the same server-side
   pattern used for comments should be replicated for them if abuse
   shows up in practice. This isn't a stopgap being passed off as the
   real fix — it's a deliberate, scoped decision about which vector
   actually needs the heavier protection first. ── */
const _rateLimits = {};
function _checkRateLimit(key, cooldownMs, friendlyMessage) {
  const now = Date.now();
  const last = _rateLimits[key] || 0;
  if (now - last < cooldownMs) {
    if (friendlyMessage) showToast(friendlyMessage);
    return false;
  }
  _rateLimits[key] = now;
  return true;
}

async function _ffToggleFollowFromProfile(userId) {
  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  if (!myUid) { psRequireLogin('Sign in to follow users'); return; }
  const btn = document.getElementById('ffp-follow-btn');
  const before = !!(btn && btn.classList.contains('following'));
  let now = before;
  try {
    const r = await toggleFollowUser(myUid, userId);
    if (typeof r === 'boolean') now = r;
  } catch (e) { console.warn('[FanFeed] follow toggle failed', e); }
  if (btn) {
    btn.classList.toggle('following', now);
    btn.textContent = now ? 'Following' : '+ Follow';
  }
  if (now !== before) {
    const c = document.getElementById('ffp-followers-count');
    if (c) c.textContent = String(Math.max(0, (parseInt(c.textContent, 10) || 0) + (now ? 1 : -1)));
  }
  try { _ffSyncFollowBadges(); } catch (e) {}
}

// Follow badge tapped directly on a video slide (skips opening full profile)
async function _ffQuickFollow(userId, badgeEl) {
  const myUid = (window._psCurrentUser && window._psCurrentUser.uid) || null;
  if (!myUid) { psRequireLogin('Sign in to follow users'); return; }
  let now = (appState.following || []).includes(userId);
  try {
    const r = await toggleFollowUser(myUid, userId);
    if (typeof r === 'boolean') now = r;
  } catch (e) { console.warn('[FanFeed] quick follow failed', e); }
  badgeEl.textContent = now ? '✓' : '+';
  try { _ffSyncFollowBadges(); } catch (e) {}
}

function _ffJumpToSlide(videoId) {
  _ffCloseProfile();
  const slide = document.querySelector(`#fanfeed-slides .ff-slide[data-id="${CSS.escape(videoId)}"]`);
  if (slide) slide.scrollIntoView({ behavior: 'instant', block: 'start' });
}

/* ── Double-tap-to-like with heart burst (single tap still toggles mute) ── */
function _ffHandleVideoTap(el, videoId) {
  const now = Date.now();
  const last = el.dataset.lastTap ? parseInt(el.dataset.lastTap, 10) : 0;
  if (now - last < 300) {
    if (!psRequireLogin('Sign in to like videos')) { el.dataset.lastTap = '0'; return; }
    _ffSpawnHeartBurst(el.parentElement);
    const uid = window._psCurrentUser.uid;
    _ffMarkLiked(videoId, null); // optimistic — reverted below if the save actually fails
    likeVideo(videoId, uid).catch((e) => {
      console.error('[FanFeed] double-tap like failed:', e);
      if (typeof showToast === 'function') showToast("Couldn't save your like. Please try again.");
    });
    el.dataset.lastTap = '0';
  } else {
    el.dataset.lastTap = String(now);
    setTimeout(() => {
      if (el.dataset.lastTap === String(now)) _ffTogglePlayPause(el);
    }, 300);
  }
}

// TikTok-style: single tap pauses/resumes and shows a big center icon that
// fades out on its own after a moment, then reappears on the next tap.
function _ffTogglePlayPause(videoEl) {
  const slide = videoEl.closest('.ff-video-frame');
  if (!slide) return;
  if (videoEl.paused) {
    videoEl.play().catch(() => {});
    _ffShowPlayPauseIcon(slide, '◻️');
  } else {
    videoEl.pause();
    _ffShowPlayPauseIcon(slide, '⏸️');
  }
}

let _ffPlayPauseIconTimer = null;
function _ffShowPlayPauseIcon(slideEl, symbol) {
  let icon = slideEl.querySelector('.ff-playpause-icon');
  if (!icon) {
    icon = document.createElement('div');
    icon.className = 'ff-playpause-icon';
    slideEl.appendChild(icon);
  }
  icon.textContent = symbol;
  icon.classList.remove('show'); // restart the fade animation even on rapid re-taps
  void icon.offsetWidth; // force reflow so the removed class actually takes effect first
  icon.classList.add('show');
  clearTimeout(_ffPlayPauseIconTimer);
  _ffPlayPauseIconTimer = setTimeout(() => icon.classList.remove('show'), 700);
}

function _ffSpawnHeartBurst(slideEl) {
  if (!slideEl) return;
  const heart = document.createElement('div');
  heart.className = 'ff-heart-burst';
  heart.textContent = '❤️';
  slideEl.appendChild(heart);
  setTimeout(() => heart.remove(), 800);
}

/* ── Horizontal swipe → open/close profile (TikTok convention) ── */
function _ffAttachSwipeHandlers(slideEl, userId, posterName) {
  let startX = 0, startY = 0, tracking = false;
  slideEl.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  slideEl.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) _ffOpenProfile(userId, posterName);
      else _ffCloseProfile();
    }
  }, { passive: true });
}

/* ── One-slide-per-swipe vertical navigation (TikTok-exact) ──
   Native CSS scroll-snap (scroll-snap-type: y mandatory + scroll-snap-stop:
   always on #fanfeed-slides / .ff-slide, set in index.html) is what actually
   moves the feed. scroll-snap-stop:always is specifically designed to stop
   at every slide even on a fast flick, so the browser's own GPU-composited
   scroll handles this correctly on its own — no JS should touch scrollTop
   during the gesture, since that's what caused the draggy, un-native feel.

   This function is now just a safety net: after the native scroll settles,
   it checks whether we landed exactly on a slide boundary (we always should,
   given scroll-snap-stop:always) and nudges into place only if not — e.g.
   if content/layout shifted mid-scroll. It never intercepts touch events. */
function _ffSetupPreciseVerticalSwipe() {
  const slidesEl = document.getElementById('fanfeed-slides');
  if (!slidesEl || slidesEl.dataset.preciseSwipeWired === '1') return;
  slidesEl.dataset.preciseSwipeWired = '1';

  let settleTimer = null;

  slidesEl.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      const h = slidesEl.clientHeight || 1;
      const nearestIndex = Math.round(slidesEl.scrollTop / h);
      const maxIndex = Math.max(0, Math.round(slidesEl.scrollHeight / h) - 1);
      const targetIndex = Math.max(0, Math.min(nearestIndex, maxIndex));
      const targetTop = targetIndex * h;

      // Only correct if we're meaningfully off — avoids fighting native
      // scroll-snap on every normal swipe, which already lands correctly.
      if (Math.abs(slidesEl.scrollTop - targetTop) > 2) {
        slidesEl.scrollTo({ top: targetTop, behavior: 'smooth' });
      }
    }, 120); // fires once the user has stopped scrolling
  }, { passive: true });
}

window.openFanFeedOverlay = openFanFeedOverlay;
window.closeFanFeedOverlay = closeFanFeedOverlay;


/* ═══════════════════════════════════════════════════════════════
   GUEST MODE · PREFERENCES · FAN SHORTS · EXPLORE AUTOPLAY · AUTO-SWIPE
   (added after the main app code so it can use everything above)
═══════════════════════════════════════════════════════════════ */

/* ── Guest mode: browse freely, sign in only when an action needs an account ── */
function psRequireLogin(reason) {
  const u = window._psCurrentUser || (window._psAuth && window._psAuth.currentUser);
  if (u && u.uid) return true;
  if (window._psCurrentUser === undefined && !window._psGuest) {
    showToast('Just a moment…');
    return false;
  }
  const scr = document.getElementById('auth-screen');
  const why = document.getElementById('auth-reason');
  if (why) why.textContent = reason || 'Sign in to continue';
  if (scr) scr.classList.remove('hidden');
  return false;
}
function psCloseAuth() {
  const scr = document.getElementById('auth-screen');
  if (scr) scr.classList.add('hidden');
}
window.psRequireLogin = psRequireLogin;
window.psCloseAuth = psCloseAuth;

/* ── Preferences (kept on this device, so they work for guests too) ── */
var PS_PREF_DEFAULTS = { autoplayExplore: 'off', autoSwipe: false, dataSaver: false, theme: 'light' };
var psPrefs = {
  _c: null,
  _load() {
    if (this._c) return this._c;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('ps_prefs_v1') || '{}') || {}; } catch (e) {}
    this._c = Object.assign({}, PS_PREF_DEFAULTS, saved);
    return this._c;
  },
  get(k) { return this._load()[k]; },
  set(k, v) {
    const c = this._load();
    c[k] = v;
    try { localStorage.setItem('ps_prefs_v1', JSON.stringify(c)); } catch (e) {}
    psApplyPrefs();
  }
};
window.psPrefs = psPrefs;

function psApplyPrefs() {
  try { psApplyTheme(); } catch (e) {}
  // autoplay rules changed → restart or stop the Explore preview
  try { psInitExploreAutoplay(); } catch (e) {}
  // auto-swipe changed → clips in the feed loop or play once
  document.querySelectorAll('#fanfeed-slides video.ff-video').forEach(v => { v.loop = !psPrefs.get('autoSwipe'); });
  const btn = document.getElementById('ff-auto-btn');
  if (btn) {
    const on = !!psPrefs.get('autoSwipe');
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const lbl = btn.querySelector('.ff-auto-lbl');
    if (lbl) lbl.textContent = on ? 'Auto-swipe on' : 'Auto-swipe off';
  }
  try { psSyncSettingsUI(); } catch (e) {}
}
function psTogglePref(key) { psPrefs.set(key, !psPrefs.get(key)); }
function psSetPref(key, val) { psPrefs.set(key, val); }
function psToggleAutoSwipe() {
  psTogglePref('autoSwipe');
  showToast(psPrefs.get('autoSwipe') ? 'Auto-swipe on' : 'Auto-swipe off');
}

function psSyncSettingsUI() {
  document.querySelectorAll('[data-pref-toggle]').forEach(el => {
    el.classList.toggle('on', !!psPrefs.get(el.dataset.prefToggle));
  });
  document.querySelectorAll('[data-pref-select]').forEach(el => {
    el.value = psPrefs.get(el.dataset.prefSelect);
  });
  const signedIn = !!(window._psCurrentUser && window._psCurrentUser.uid);
  document.querySelectorAll('[data-acct="in"]').forEach(el => { el.style.display = signedIn ? '' : 'none'; });
  document.querySelectorAll('[data-acct="out"]').forEach(el => { el.style.display = signedIn ? 'none' : ''; });
  const dataSaver = !!psPrefs.get('dataSaver');
  const sel = document.querySelector('[data-pref-select="autoplayExplore"]');
  if (sel) sel.disabled = dataSaver;
}
async function psClearCache() {
  try {
    if (window.caches && caches.keys) { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); }
    sessionStorage.clear();
    showToast('Cache cleared');
  } catch (e) { showToast('Could not clear cache'); }
}
function psInstallApp() {
  const b = document.getElementById('pwa-install-btn');
  if (b && getComputedStyle(b).display !== 'none') b.click();
  else showToast('To install, open your browser menu and choose Add to Home screen');
}
function psOpenSignIn() { psRequireLogin('Sign in to PitchSide'); }
window.addEventListener('load', () => { try { psApplyPrefs(); } catch (e) {} });

/* ── Auto-swipe: move the Fan Feed to the next video ── */
function _ffAutoAdvance(slideEl) {
  const next = slideEl && slideEl.nextElementSibling;
  const box = document.getElementById('fanfeed-slides');
  if (next && box) box.scrollTo({ top: next.offsetTop, behavior: 'smooth' });
}

/* ── Explore: muted preview autoplay, one card at a time ── */
var _exAutoObs = null, _exAutoId = null, _exAutoTimer = null;

function psAutoplayAllowed() {
  if (psPrefs.get('dataSaver')) return false;
  const mode = psPrefs.get('autoplayExplore');
  if (mode === 'off') return false;
  const c = navigator.connection || {};
  if (c.saveData) return false;
  if (mode === 'wifi') return c.type === 'wifi' || c.type === 'ethernet';
  return true;
}
function _exAutoStop() {
  clearTimeout(_exAutoTimer);
  if (_exAutoId == null) return;
  const slot = document.getElementById('vcard-embed-' + _exAutoId);
  if (slot) {
    const vid = slot.querySelector('video');
    if (vid) { try { vid.pause(); } catch (e) {} }
    slot.innerHTML = '';
    slot.style.display = 'none';
  }
  _exAutoId = null;
}
function _exAutoStart(card) {
  _exAutoStop();
  const id = card.dataset.videoid;
  const v = (window.VIDEOS || []).find(x => String(x.id) === String(id));
  const slot = document.getElementById('vcard-embed-' + id);
  if (!v || !slot || v.userPost || v.playerPost) return;
  const r = (typeof _hlResolveSource === 'function') ? _hlResolveSource(v) : null;
  if (!r || !r.src) return;
  const style = 'display:block;position:absolute;inset:0;width:100%;height:100%;background:#000;overflow:hidden;pointer-events:none;z-index:2;';
  if (r.isNative) {
    if (/\.m3u8/i.test(r.src) && !document.createElement('video').canPlayType('application/vnd.apple.mpegurl')) return;
    slot.style.cssText = style;
    slot.innerHTML = '<video muted loop playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;"></video>';
    const vid = slot.firstChild;
    vid.muted = true;
    vid.src = r.src;
    const p = vid.play(); if (p && p.catch) p.catch(() => {});
  } else {
    let src = r.src;
    try {
      const u = new URL(src, location.href);
      if (!/youtube\.com|youtube-nocookie\.com/.test(u.hostname)) return;
      u.hostname = 'www.youtube-nocookie.com';
      u.searchParams.set('autoplay', '1'); u.searchParams.set('mute', '1');
      u.searchParams.set('controls', '0'); u.searchParams.set('playsinline', '1');
      u.searchParams.set('rel', '0'); u.searchParams.set('modestbranding', '1');
      src = u.toString();
    } catch (e) { return; }
    slot.style.cssText = style;
    const f = document.createElement('iframe');
    f.src = src; f.setAttribute('allow', 'autoplay; encrypted-media'); f.tabIndex = -1;
    f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;';
    slot.innerHTML = ''; slot.appendChild(f);
  }
  _exAutoId = String(id);
}
function psInitExploreAutoplay() {
  if (_exAutoObs) { _exAutoObs.disconnect(); _exAutoObs = null; }
  _exAutoStop();
  if (!psAutoplayAllowed() || !('IntersectionObserver' in window)) return;
  const page = document.getElementById('page-explore');
  if (!page || !page.classList.contains('active')) return;
  const ratios = new Map();
  _exAutoObs = new IntersectionObserver(entries => {
    entries.forEach(e => ratios.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
    let best = null, bestR = 0.6;
    ratios.forEach((r, el) => { if (r >= bestR) { best = el; bestR = r; } });
    if (!best) { _exAutoStop(); return; }
    if (String(best.dataset.videoid) !== String(_exAutoId)) {
      clearTimeout(_exAutoTimer);
      _exAutoTimer = setTimeout(() => { if (document.body.contains(best)) _exAutoStart(best); }, 900);
    }
  }, { threshold: [0, 0.6, 0.8, 1] });
  document.querySelectorAll('#explore-grid .vcard[data-videoid]').forEach(c => _exAutoObs.observe(c));
}

/* Relationship tabs only render fan posts from the signed-in user's social graph. */
async function _renderRelationshipFeed(type) {
  const container = document.getElementById('explore-grid');
  if (!container) return;
  const user = window._psCurrentUser;
  if (!user?.uid) {
    container.innerHTML = `<p class="relationship-empty">Sign in to see videos from people you follow. <button onclick="psRequireLogin('Sign in to see Following and Friends videos')">Sign in</button></p>`;
    return;
  }
  const following = [...new Set((appState.following || []).filter(Boolean))];
  const followers = [...new Set((appState.followers || []).filter(Boolean))];
  const friendIds = following.filter(id => followers.includes(id));
  const visibleIds = type === 'following' ? following : friendIds;
  container.innerHTML = '<p class="relationship-empty">Loading posts from your network…</p>';
  let posts = [];
  const fs = window._psFs, db = window._psDb;
  try {
    if (visibleIds.length && fs?.getDocs && fs?.query && fs?.where && fs?.limit) {
      // Query Firestore by creator, never by the entire public highlights pool.
      // Firestore `in` accepts at most 30 IDs per query; split larger graphs.
      const batches = [];
      for (let i = 0; i < visibleIds.length; i += 30) batches.push(visibleIds.slice(i, i + 30));
      const snaps = await Promise.all(batches.map(ids =>
        fs.getDocs(fs.query(fs.collection(db, 'posts'), fs.where('userId', 'in', ids), fs.limit(100)))
      ));
      const byId = new Map();
      snaps.forEach(snap => snap.docs.forEach(doc => byId.set(doc.id, _psPostDocToVideo(doc))));
      posts = [...byId.values()];
    }
  } catch (error) {
    console.warn('[Explore] relationship post query failed; using already-loaded network posts only:', error);
    posts = VIDEOS.filter(v => v.userPost && !v.playerPost && v.userId && visibleIds.includes(v.userId));
  }
  if (window._activeExploreSource !== type) return;
  posts = posts.filter(v => v.userPost && !v.playerPost && v.userId && visibleIds.includes(v.userId))
    .sort((a, b) => (b._ts || 0) - (a._ts || 0));
  if (posts.length) {
    container.innerHTML = posts.map(_videoToExploreCard).join('');
    requestAnimationFrame(() => _startScrollObserver());
    return;
  }
  if (type === 'following') {
    container.innerHTML = `<p class="relationship-empty">No videos from people you follow yet. Follow fans to see their Shorts here.</p>`;
    return;
  }
  // If there are no mutual follows, offer people who already follow the user
  // so a follow-back immediately makes them a Friend.
  const suggestions = followers.filter(id => id !== user.uid && !following.includes(id));
  if (!suggestions.length) {
    container.innerHTML = `<p class="relationship-empty">No mutual follows yet. When someone follows you, follow them back to make a Friend.</p>`;
    return;
  }
  container.innerHTML = '<p class="relationship-empty">No mutual follows yet — follow someone back to make a Friend.</p><section class="friend-suggestions"><div class="friend-suggestions-title">People following you</div><div class="friend-suggestions-list" id="friend-suggestions-list">Loading…</div></section>';
  if (!fs || !db || !fs.getDoc) return;
  const profiles = await Promise.all(suggestions.map(async id => {
    try {
      const snap = await fs.getDoc(fs.doc(db, 'userProfiles', id));
      return { id, ...(snap.exists() ? snap.data() : {}) };
    } catch (e) { return { id }; }
  }));
  if (window._activeExploreSource !== 'friends') return;
  const list = document.getElementById('friend-suggestions-list');
  if (!list) return;
  list.innerHTML = profiles.map(p => {
    const name = _h(p.name || p.displayName || p.username || 'PitchSide fan');
    const avatar = p.avatar || p.photoURL || p.photoUrl || '';
    const avatarHtml = avatar ? `<img src="${_h(avatar)}" alt="" loading="lazy">` : `<span>${_h(_ffAvatarInitial(name))}</span>`;
    return `<div class="friend-suggestion"><div class="friend-suggestion-avatar">${avatarHtml}</div><span class="friend-suggestion-name">${name}</span><button onclick="_followBackFromFriends('${_h(user.uid)}','${_h(p.id)}',this)">Follow back</button></div>`;
  }).join('');
}

async function _followBackFromFriends(currentUserId, targetUserId, button) {
  if (button) { button.disabled = true; button.textContent = 'Following…'; }
  const result = await toggleFollowUser(currentUserId, targetUserId);
  if (result) {
    showToast('Followed back — their videos will appear in Friends');
    _renderRelationshipFeed('friends');
  } else if (button) { button.disabled = false; button.textContent = 'Follow back'; }
}

/* ── Fan shorts: tall swipe-left cards for fan + player posts ── */
function _fsCard(v) {
  const t = v.thumbnail || '';
  const isVid = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(t);
  const isHls = /\.m3u8/i.test(t);
  let media = '';
  if (t && !isVid && !isHls) media = `<img src="${_h(applyCloudinaryQuality(t))}" alt="" loading="lazy" decoding="async" onerror="this.style.display='none'">`;
  const uid = v.userId ? _h(v.userId) : '';
  return `<div class="fs-card" data-videoid="${_h(String(v.id))}" onclick="openHlPlayerById(this.dataset.videoid)">
    <div class="fs-thumb">${media}<span class="fs-likes">❤ <span data-likes-for="${_h(String(v.id))}">${formatCount(psLikeCount(v))}</span></span></div>
    <div class="fs-cap">${_h(v.title)}</div>
    <div class="fs-by"><span class="fs-av" ${uid ? `data-av-uid="${uid}"` : ''}>${_h(_ffAvatarInitial(v.userName || v.poster))}</span><span class="fs-handle" ${uid ? `data-hdl-uid="${uid}"` : ''}>${uid ? '@fan' : _h(v.poster || '@fan')}</span></div>
  </div>`;
}
function _fsRowHtml(title, items) {
  return `<div class="fs-section" style="grid-column:1/-1;">
    <div class="fs-head"><span>${_h(title)}</span><span class="fs-hint">Swipe ›</span></div>
    <div class="fs-rail">${items.map(_fsCard).join('')}</div>
  </div>`;
}
function _renderShortsTab(type) {
  const container = document.getElementById('explore-grid');
  if (!container) return;
  if (type === 'fan') {
    const fans = VIDEOS.filter(v => v.userPost && !v.playerPost).sort((a, b) => (b._ts || 0) - (a._ts || 0));
    if (!fans.length) {
      container.innerHTML = '<p class="relationship-empty">No Fan Shorts yet. Be the first to share a football moment.</p>';
    } else {
      container.innerHTML = _exBuildPage(fans.map(_videoToExploreCard), []);
    }
    requestAnimationFrame(() => _startScrollObserver());
    return;
  }
  const pool = VIDEOS.filter(v => type === 'player' ? v.playerPost === true : (v.userPost && !v.playerPost));
  if (!pool.length) {
    container.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text3);"><div style="font-size:40px;margin-bottom:12px;">${type === 'fan' ? '👥' : '⭐'}</div>No ${type} posts yet.</div>`;
    return;
  }
  const ts = v => v._ts || 0;
  const score = v => (v.likes || 0) * 3 + (v.comments || 0) * 4 + (v.views || 0);
  const text = v => String(v.title || '') + ' ' + String(v.cat || '') + ' ' + String(v.competition || '');
  const has = re => v => re.test(text(v));
  const signedIn = !!(window._psCurrentUser && window._psCurrentUser.uid);
  const following = (typeof appState !== 'undefined' && appState.following) || [];
  let html = '';
  const add = (title, items, min) => { if (items.length >= min) html += _fsRowHtml(title, items.slice(0, 8)); };

  add('Trending', [...pool].filter(v => score(v) > 0).sort((a, b) => score(b) - score(a)), 1);
  add('Latest', [...pool].sort((a, b) => ts(b) - ts(a)), 1);

  // Following — personal row, needs an account
  if (!signedIn) {
    html += `<div class="fs-section" style="grid-column:1/-1;"><div class="fs-head"><span>Following</span></div>
      <div class="fs-empty">Sign in to see videos from people you follow.<button onclick="psRequireLogin('Sign in to see videos from people you follow')">Sign in</button></div></div>`;
  } else {
    const mine = [...pool].filter(v => v.userId && following.includes(v.userId)).sort((a, b) => ts(b) - ts(a));
    if (mine.length) html += _fsRowHtml('Following', mine.slice(0, 8));
    else html += `<div class="fs-section" style="grid-column:1/-1;"><div class="fs-head"><span>Following</span></div><div class="fs-empty">Follow fans to see their videos here.</div></div>`;
  }

  add('Goals', pool.filter(has(/goal|screamer|banger|strike|volley|free.?kick|penalt|header/i)), 5);
  add('Skills', pool.filter(has(/skill|trick|dribbl|nutmeg|juggl|freestyle|flick|rabona/i)), 5);
  add('Match day', pool.filter(v => v.taggedMatch || has(/match ?day|stadium|derby|ultra|atmosphere|chant|fixture|kick.?off/i)(v)), 5);
  add('Nigeria', pool.filter(has(/nigeria|npfl|naija|super eagles|lagos|abuja|enyimba|kano|rivers united|remo|plateau/i)), 5);

  container.innerHTML = html + _exFooterHtml();
  requestAnimationFrame(() => _startScrollObserver());
}


/* ═══ Explore pagination + footer ═══ */
function _exBuildPage(items, fanPool) {
  const EX_PAGE_SIZE = 50;   // cards per page
  const EX_RAIL_EVERY = 7;   // one Fan shorts rail after every 7 official cards
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / EX_PAGE_SIZE));
  let page = Math.min(Math.max(1, window._exPage || 1), pages);
  window._exPage = page;
  window._exItems = items; window._exFan = fanPool;
  const slice = items.slice((page - 1) * EX_PAGE_SIZE, page * EX_PAGE_SIZE);
  const RAIL = 8;
  let html = '', railNo = 0;
  slice.forEach((item, i) => {
    html += item;
    if ((i + 1) % EX_RAIL_EVERY === 0 && fanPool.length) {
      // different fan clips on each page
      const start = (((page - 1) * 3 + railNo) * RAIL) % fanPool.length;
      const part = fanPool.slice(start, start + RAIL);
      if (part.length) html += _fsRowHtml(railNo === 0 && page === 1 ? 'Fan shorts' : 'More from fans', part);
      railNo++;
    }
  });
  if (!railNo && fanPool.length && page === 1) html += _fsRowHtml('Fan shorts', fanPool.slice(0, RAIL));
  return html + _exPagerHtml(page, pages) + _exFooterHtml();
}

function _exPagerHtml(page, pages) {
  if (pages <= 1) return '';
  const nums = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  const btn = (label, target, cls, aria) =>
    `<button class="ex-pg ${cls || ''}" ${target ? `onclick="psExploreGoto(${target})"` : 'disabled'} ${aria ? `aria-label="${aria}"` : ''}>${label}</button>`;
  return `<div class="ex-pager" style="grid-column:1/-1;">
    ${btn('‹', page > 1 ? page - 1 : 0, 'ex-pg-arrow', 'Previous page')}
    ${nums.map(n => n === '…' ? '<span class="ex-pg-gap">…</span>' : btn(n, n === page ? 0 : n, n === page ? 'on' : '', 'Page ' + n)).join('')}
    ${btn('›', page < pages ? page + 1 : 0, 'ex-pg-arrow', 'Next page')}
  </div>`;
}

function psExploreGoto(n) {
  window._exPage = n;
  const container = document.getElementById('explore-grid');
  if (!container || !window._exItems) return;
  container.innerHTML = _exBuildPage(window._exItems, window._exFan || []);
  requestAnimationFrame(() => _startScrollObserver());
  const pills = document.querySelector('#page-explore .pill');
  if (pills && pills.scrollIntoView) pills.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function _exFooterHtml() {
  return `<div class="ex-footer" style="grid-column:1/-1;">
    <div class="ex-footer-title">PitchSide ⚽ Football, live</div>
    <p>PitchSide is a football social app for real fans. Follow live scores, watch match highlights, keep up with the NPFL and the top leagues, chat in the War Room on match day, and share your own goals, skills and stadium moments as fan shorts.</p>
    <p>Fan videos are posted by the PitchSide community. Official highlights and football news are added throughout the week. Browsing is free and you don't need an account. Sign in when you want to like, comment, follow or post.</p>
    <div class="ex-footer-tags">Live scores · Match highlights · NPFL · Fan shorts · War Room · PitchSide AI · Football news</div>
    <div class="ex-footer-links">
      <a onclick="openSettingsMenu('legal')">Terms and policies</a>
      <a onclick="psInstallApp()">Install PitchSide</a>
      <a onclick="switchPage('settings', document.getElementById('nav-more'))">Settings</a>
    </div>
  </div>`;
}


/* ── Username recovery: if your reserved @name exists but your profile lost it, put it back ── */
async function _psRecoverHandle(uid) {
  try {
    const { collection, query, where, limit, getDocs, doc, setDoc, db } = window._psFs || {};
    if (!db || !getDocs) return;
    const snap = await getDocs(query(collection(db, 'handles'), where('uid', '==', uid), limit(2)));
    if (snap.size !== 1) return;   // none, or several (can't tell which is current) — leave it alone
    const h = snap.docs[0].id;
    profileData.handle = h;
    const el = document.getElementById('profile-username');
    if (el) el.textContent = '@' + h;
    await setDoc(doc(db, 'users', uid), { handle: h }, { merge: true });
  } catch (e) { console.warn('[Profile] handle recovery failed:', e); }
}

/* ── Real like counts on Explore cards (they live in videoMetrics, not on the post) ── */
function psLikeCount(v) {
  const m = (typeof appState !== 'undefined' && appState.videoMetrics) ? appState.videoMetrics[String(v.id)] : null;
  if (m && Array.isArray(m.likes)) return m.likes.length;
  if (m && typeof m.likeCount === 'number') return m.likeCount;
  return v.likes || 0;
}
async function psHydrateLikeCounts() {
  try {
    const fs = window._psFs; if (!fs || !fs.db) return;
    const els = [...document.querySelectorAll('#explore-grid [data-likes-for]')];
    for (const el of els) {
      const id = el.dataset.likesFor;
      if (!id.startsWith('fs_')) continue;               // fan posts only
      let m = appState.videoMetrics[id];
      if (!m) {
        try {
          const snap = await fs.getDoc(fs.doc(fs.db, 'videoMetrics', id));
          if (snap.exists()) { m = appState.videoMetrics[id] = { id, ...snap.data() }; }
          else { appState.videoMetrics[id] = { id, likes: [] }; m = appState.videoMetrics[id]; }
        } catch (e) { continue; }
      }
      const n = Array.isArray(m.likes) ? m.likes.length : (m.likeCount || 0);
      el.textContent = (el.dataset.prefix || '') + formatCount(n);
    }
  } catch (e) {}
}

// Tapping a creator name on an official highlight used to throw an error (the function didn't exist). Official channels have no profile page, so this is intentionally a no-op.
function openCreatorProfile() {}


/* ── One call that makes my new username / photo show up everywhere ── */
function psRefreshMyIdentity() {
  try {
    const me = window._psCurrentUser && window._psCurrentUser.uid;
    if (!me) return;
    if (typeof _identityCache !== 'undefined') delete _identityCache[me];
    // my own profile header
    const un = document.getElementById('profile-username');
    if (un) un.textContent = profileData.handle ? '@' + profileData.handle : '';
    const pn = document.getElementById('profile-name');
    if (pn && profileData.name) pn.textContent = profileData.name;
    if (profileData.avatarUrl) {
      const img = document.getElementById('profile-avatar-img');
      if (img) { img.src = profileData.avatarUrl; img.style.display = 'block'; }
      const ini = document.getElementById('profile-initials');
      if (ini) ini.style.display = 'none';
    }
    // every avatar / handle already drawn (cards, comments, feed headers)
    _psHydrateAvatars(document);
    document.querySelectorAll('.ff-slide').forEach(sl => {
      const uid = sl.dataset.userId || sl.getAttribute('data-uid');
      if (uid === me && profileData) {
        _applyIdentityToSlide(sl, { name: profileData.name, handle: profileData.handle, avatarUrl: profileData.avatarUrl });
      }
    });
  } catch (e) { console.warn('[Profile] identity refresh failed:', e); }
}


/* ── Theme: light / dark (black and green) / match phone ── */
function psApplyTheme() {
  const t = psPrefs.get('theme') || 'light';
  const dark = t === 'dark' || (t === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#070a08' : '#10b981');
}
if (window.matchMedia) {
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (psPrefs.get('theme') === 'system') psApplyTheme(); }); } catch (e) {}
}
