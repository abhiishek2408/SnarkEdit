import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Link2,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  ClipboardPaste,
  Video,
  Film,
  Tv,
  MonitorPlay,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Repeat,
  Plus,
  ListVideo,
  Search,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  ShieldCheck,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';

const STORAGE_KEY_LINKS = 'snarkedit_cloud_video_links_v1';
const STORAGE_KEY_RESOLVER = 'snarkedit_cloud_video_resolver_v1';

const TERABOX_DOMAINS = [
  'terabox.com',
  '1024terabox.com',
  '1024tera.com',
  'teraboxapp.com',
  'teraboxlink.com',
  'teraboxshare.com',
  'terafileshare.com',
  'terasharefile.com',
  'freeterabox.com',
  '4funbox.com',
  'mirrobox.com',
  'nephobox.com',
  'momerybox.com',
  'gibbig.com',
  'tibibox.com',
];

const FLEZEN_DOMAINS = ['flezen.com', 'flezen.io', 'flezen.top', 'flezen.xyz'];
const FILENEXT_DOMAINS = ['filenext.com', 'filenext.io', 'filenext.app'];

const PLATFORM_META = {
  terabox: {
    id: 'terabox',
    label: 'TeraBox',
    color: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.14)',
    hint: 'Supports terabox.com, 1024terabox.com, teraboxapp.com, teraboxlink.com, nephobox.com & mirrors',
  },
  flezen: {
    id: 'flezen',
    label: 'Flezen',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.14)',
    hint: 'Supports flezen.com/s/... video & file share links',
  },
  filenext: {
    id: 'filenext',
    label: 'FileNext',
    color: '#0d9488',
    bg: 'rgba(13, 148, 136, 0.14)',
    hint: 'Supports filenext.com / filenext.io / filenext.app share & stream links',
  },
  direct: {
    id: 'direct',
    label: 'Direct Stream',
    color: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.14)',
    hint: 'Direct .mp4, .webm, .mov, .m4v, .mkv, or .m3u8 media URL',
  },
  other: {
    id: 'other',
    label: 'Web Link',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    hint: 'External web video or share URL',
  },
};

const extractFirstUrl = (rawText) => {
  if (!rawText) return '';
  const trimmed = rawText.trim();
  const urlMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  if (urlMatch) {
    return urlMatch[0].replace(/[),.;!?]+$/, '');
  }
  const bareMatch = trimmed.match(
    /(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|io|app|top|xyz|net|org|co|me)(?:\/[^\s"'<>]*)?/i
  );
  if (bareMatch) {
    return `https://${bareMatch[0].replace(/[),.;!?]+$/, '')}`;
  }
  return '';
};

const extractAllUrls = (rawText) => {
  if (!rawText) return [];
  const matches = rawText.match(/https?:\/\/[^\s"'<>]+/gi) || [];
  const cleaned = matches.map((u) => u.replace(/[),.;!?]+$/, ''));
  if (cleaned.length > 0) {
    return Array.from(new Set(cleaned));
  }
  const lines = rawText
    .split(/[\n\r]+/)
    .map((line) => extractFirstUrl(line))
    .filter(Boolean);
  return Array.from(new Set(lines));
};

const isDirectMediaUrl = (urlString) => {
  if (!urlString) return false;
  if (/^blob:/i.test(urlString)) return true;
  try {
    const u = new URL(urlString);
    const pathLower = u.pathname.toLowerCase();
    if (/\.(mp4|webm|ogg|ogv|mov|m4v|mkv|m3u8)(\?|#|$)/i.test(pathLower)) {
      return true;
    }
    const mime = (u.searchParams.get('mime') || u.searchParams.get('response-content-type') || '').toLowerCase();
    if (mime.startsWith('video/')) return true;
  } catch {
    return /\.(mp4|webm|ogg|mov|m4v|mkv|m3u8)(\?|#|$)/i.test(urlString);
  }
  return false;
};

const parseVideoLink = (rawInput) => {
  const normalizedUrl = extractFirstUrl(rawInput);
  if (!normalizedUrl) {
    return { valid: false, error: 'Please paste a valid TeraBox, Flezen, FileNext, or video URL.' };
  }

  let parsed;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    return { valid: false, error: 'The URL format looks invalid. Make sure it starts with https://' };
  }

  if (!['http:', 'https:', 'blob:'].includes(parsed.protocol)) {
    return { valid: false, error: 'Only http:// and https:// video links are supported.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const pathParts = parsed.pathname.split('/').filter(Boolean);

  let platform = 'other';
  let shareId = '';
  let alternates = [];

  if (TERABOX_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`)) || host.includes('terabox')) {
    platform = 'terabox';
    const surlParam = parsed.searchParams.get('surl');
    if (surlParam) {
      shareId = surlParam;
    } else if (pathParts[0] === 's' && pathParts[1]) {
      shareId = pathParts[1];
    } else if (pathParts.length > 0) {
      shareId = pathParts[pathParts.length - 1];
    }

    if (shareId) {
      const cleanSurl = shareId.startsWith('1') && shareId.length > 12 ? shareId.slice(1) : shareId;
      alternates = [
        { label: '1024terabox.com', url: `https://1024terabox.com/s/${shareId}` },
        { label: 'terabox.com', url: `https://www.terabox.com/sharing/link?surl=${cleanSurl}` },
        { label: 'teraboxapp.com', url: `https://teraboxapp.com/s/${shareId}` },
      ];
    }
  } else if (FLEZEN_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`)) || host.includes('flezen')) {
    platform = 'flezen';
    if (['s', 'v', 'f', 'd'].includes(pathParts[0]) && pathParts[1]) {
      shareId = pathParts[1];
    } else if (pathParts.length > 0) {
      shareId = pathParts[pathParts.length - 1];
    }
    if (shareId) {
      alternates = [
        { label: 'flezen.com/s/', url: `https://flezen.com/s/${shareId}` },
      ];
    }
  } else if (FILENEXT_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`)) || host.includes('filenext')) {
    platform = 'filenext';
    shareId =
      parsed.searchParams.get('id') ||
      parsed.searchParams.get('file') ||
      (['s', 'f', 'd', 'v'].includes(pathParts[0]) && pathParts[1] ? pathParts[1] : pathParts[0] || '');
  } else if (isDirectMediaUrl(normalizedUrl)) {
    platform = 'direct';
    shareId = pathParts[pathParts.length - 1] || 'stream';
  }

  // Note: If direct media file URL is hosted on any platform, keep direct flag too
  const directMedia = isDirectMediaUrl(normalizedUrl);
  if (directMedia && platform !== 'direct') {
    // keep platform brand while marking direct playable
  }

  return {
    valid: true,
    url: normalizedUrl,
    host,
    platform,
    shareId,
    isDirectMedia: directMedia,
    alternates,
  };
};

const formatTime = (seconds) => {
  if (!seconds || !Number.isFinite(seconds)) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

const CloudVideoPlayerPage = ({ theme, toggleTheme }) => {
  const [linkInput, setLinkInput] = useState('');
  const [directStreamInput, setDirectStreamInput] = useState('');
  const [activeEntry, setActiveEntry] = useState(null);
  const [viewMode, setViewMode] = useState('auto'); // 'auto' | 'player' | 'embed' | 'launcher'
  const [theaterMode, setTheaterMode] = useState(false);

  // Player state
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLoop, setIsLoop] = useState(false);
  const [playerError, setPlayerError] = useState('');

  // Saved playlist / history
  const [savedLinks, setSavedLinks] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LINKS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [historyQuery, setHistoryQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  // Batch modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchText, setBatchText] = useState('');

  // Resolver settings (optional custom backend endpoint)
  const [showResolverSettings, setShowResolverSettings] = useState(false);
  const [resolverEndpoint, setResolverEndpoint] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_RESOLVER) || '';
    } catch {
      return '';
    }
  });
  const [isResolving, setIsResolving] = useState(false);
  const [resolveNote, setResolveNote] = useState('');

  // Feedback state
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LINKS, JSON.stringify(savedLinks));
    } catch {
      // ignore storage quota errors
    }
  }, [savedLinks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RESOLVER, resolverEndpoint);
    } catch {
      // ignore
    }
  }, [resolverEndpoint]);

  const showToast = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3200);
  };

  const copyText = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  const openInNewTab = (url) => {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openPopoutWindow = (url) => {
    if (!url) return;
    const w = Math.min(1040, window.screen.availWidth - 40);
    const h = Math.min(680, window.screen.availHeight - 60);
    const left = Math.max(0, Math.round((window.screen.availWidth - w) / 2));
    const top = Math.max(0, Math.round((window.screen.availHeight - h) / 2));
    window.open(
      url,
      'snarkedit_video_popout',
      `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
  };

  const openInVlc = (url) => {
    if (!url) return;
    window.location.href = `vlc://${url}`;
  };

  const tryResolveUrl = async (targetUrl, entryId) => {
    const customApi = resolverEndpoint.trim();
    if (!customApi) return null;

    setIsResolving(true);
    setResolveNote('');
    try {
      const requestUrl = customApi.includes('{url}')
        ? customApi.replace('{url}', encodeURIComponent(targetUrl))
        : `${customApi}${customApi.includes('?') ? '&' : '?'}url=${encodeURIComponent(targetUrl)}`;

      const res = await fetch(requestUrl);
      if (!res.ok) throw new Error(`Resolver returned HTTP ${res.status}`);
      const data = await res.json();
      const resolvedStream =
        data.streamUrl ||
        data.stream_url ||
        data.directUrl ||
        data.direct_link ||
        data.downloadUrl ||
        data.url ||
        '';

      if (resolvedStream && resolvedStream !== targetUrl) {
        setDirectStreamInput(resolvedStream);
        setActiveEntry((prev) =>
          prev && prev.id === entryId
            ? {
                ...prev,
                streamUrl: resolvedStream,
                title: data.title || prev.title,
              }
            : prev
        );
        setSavedLinks((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  streamUrl: resolvedStream,
                  title: data.title || item.title,
                }
              : item
          )
        );
        setViewMode('player');
        setResolveNote('Stream URL resolved from your endpoint.');
        return resolvedStream;
      } else {
        setResolveNote(data.message || 'Resolver responded without a direct stream URL. Use Open Link or Embed.');
      }
    } catch (err) {
      setResolveNote(`Resolver note: ${err.message}`);
    } finally {
      setIsResolving(false);
    }
    return null;
  };

  const loadVideoLink = async (rawValue, options = {}) => {
    setError('');
    setPlayerError('');
    setResolveNote('');
    const parsed = parseVideoLink(rawValue);
    if (!parsed.valid) {
      setError(parsed.error);
      return;
    }

    const existing = savedLinks.find((item) => item.url === parsed.url);
    const defaultTitle =
      options.title ||
      existing?.title ||
      `${PLATFORM_META[parsed.platform].label}${parsed.shareId ? ` • ${parsed.shareId.slice(0, 12)}` : ''}`;

    const entry = {
      id: existing?.id || `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: parsed.url,
      streamUrl: options.streamUrl || existing?.streamUrl || (parsed.isDirectMedia ? parsed.url : ''),
      platform: parsed.platform,
      host: parsed.host,
      shareId: parsed.shareId,
      alternates: parsed.alternates,
      isDirectMedia: parsed.isDirectMedia,
      title: defaultTitle,
      addedAt: existing?.addedAt || Date.now(),
    };

    setActiveEntry(entry);
    setDirectStreamInput(entry.streamUrl || '');
    setIframeKey((k) => k + 1);

    if (entry.streamUrl) {
      setViewMode('player');
    } else if (options.preferredMode) {
      setViewMode(options.preferredMode);
    } else {
      setViewMode('embed');
    }

    // Save to top of history if new or update timestamp
    setSavedLinks((prev) => {
      const filtered = prev.filter((item) => item.url !== entry.url);
      return [entry, ...filtered].slice(0, 60);
    });

    if (!entry.streamUrl && resolverEndpoint.trim()) {
      await tryResolveUrl(entry.url, entry.id);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    loadVideoLink(linkInput);
  };

  const handlePasteFromClipboard = async () => {
    setError('');
    try {
      const text = await navigator.clipboard.readText();
      if (!text?.trim()) {
        setError('Clipboard is empty.');
        return;
      }
      setLinkInput(text.trim());
      loadVideoLink(text.trim());
    } catch {
      setError('Clipboard access was denied. Please paste the link manually (Ctrl+V).');
    }
  };

  const handleApplyDirectStream = (e) => {
    e.preventDefault();
    if (!activeEntry) return;
    const stream = extractFirstUrl(directStreamInput);
    if (!stream) {
      setPlayerError('Please enter a valid direct stream URL (.mp4, .webm, etc.).');
      return;
    }
    setPlayerError('');
    setActiveEntry((prev) => ({ ...prev, streamUrl: stream }));
    setSavedLinks((prev) =>
      prev.map((item) => (item.id === activeEntry.id ? { ...item, streamUrl: stream } : item))
    );
    setViewMode('player');
    showToast('Loaded stream into built-in player.');
  };

  const handleBatchAdd = () => {
    const urls = extractAllUrls(batchText);
    if (!urls.length) {
      setError('No valid URLs found in the batch text.');
      return;
    }

    const added = [];
    urls.forEach((rawUrl) => {
      const parsed = parseVideoLink(rawUrl);
      if (parsed.valid) {
        added.push({
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: parsed.url,
          streamUrl: parsed.isDirectMedia ? parsed.url : '',
          platform: parsed.platform,
          host: parsed.host,
          shareId: parsed.shareId,
          alternates: parsed.alternates,
          isDirectMedia: parsed.isDirectMedia,
          title: `${PLATFORM_META[parsed.platform].label}${parsed.shareId ? ` • ${parsed.shareId.slice(0, 12)}` : ''}`,
          addedAt: Date.now(),
        });
      }
    });

    if (!added.length) {
      setError('Could not recognize any valid links from that text.');
      return;
    }

    setSavedLinks((prev) => {
      const existingUrls = new Set(prev.map((p) => p.url));
      const uniqueNew = added.filter((a) => !existingUrls.has(a.url));
      return [...uniqueNew, ...prev].slice(0, 80);
    });

    setBatchText('');
    setShowBatchModal(false);
    showToast(`Added ${added.length} video link(s) to queue.`);

    if (!activeEntry && added[0]) {
      setLinkInput(added[0].url);
      loadVideoLink(added[0].url);
    }
  };

  // HTML5 Video controls handlers
  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const seekBy = (delta) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + delta));
  };

  const changeSpeed = (rate) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const togglePiP = async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (videoRef.current && document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch {
      // ignore PiP errors
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageRef.current) {
        await stageRef.current.requestFullscreen();
      }
    } catch {
      // ignore fullscreen errors
    }
  };

  const filteredLinks = useMemo(() => {
    return savedLinks.filter((item) => {
      if (filterPlatform !== 'all' && item.platform !== filterPlatform) return false;
      if (historyQuery.trim()) {
        const q = historyQuery.trim().toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.url?.toLowerCase().includes(q) ||
          item.shareId?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [savedLinks, filterPlatform, historyQuery]);

  const activeQueueIndex = activeEntry
    ? filteredLinks.findIndex((item) => item.id === activeEntry.id || item.url === activeEntry.url)
    : -1;

  const playAdjacent = (offset) => {
    if (!filteredLinks.length) return;
    const nextIdx = activeQueueIndex === -1 ? 0 : activeQueueIndex + offset;
    if (nextIdx >= 0 && nextIdx < filteredLinks.length) {
      const target = filteredLinks[nextIdx];
      setLinkInput(target.url);
      loadVideoLink(target.url, { title: target.title, streamUrl: target.streamUrl });
    }
  };

  const saveRename = (id) => {
    const clean = editingTitle.trim();
    if (clean) {
      setSavedLinks((prev) => prev.map((item) => (item.id === id ? { ...item, title: clean } : item)));
      if (activeEntry?.id === id) {
        setActiveEntry((prev) => ({ ...prev, title: clean }));
      }
    }
    setEditingId(null);
  };

  const deleteSavedItem = (id) => {
    setSavedLinks((prev) => prev.filter((item) => item.id !== id));
    if (activeEntry?.id === id) {
      setActiveEntry(null);
    }
  };

  const activePlatformInfo = activeEntry ? PLATFORM_META[activeEntry.platform] || PLATFORM_META.other : null;
  const effectiveMode =
    viewMode === 'player' && activeEntry?.streamUrl
      ? 'player'
      : viewMode === 'launcher'
      ? 'launcher'
      : activeEntry?.streamUrl && viewMode === 'auto'
      ? 'player'
      : 'embed';

  return (
    <div className="app-container reducer-page pdf-tool-page video-opener-page">
      <Navbar onHome={() => {}} theme={theme} toggleTheme={toggleTheme} hideEditorControls={true} />

      <main className="reducer-shell">
        <section className={`reducer-workspace ${theaterMode ? 'video-theater-mode' : ''}`}>
          {/* Header */}
          <div className="reducer-heading">
            <div>
              <p>Cloud Media Tools</p>
              <h1>TeraBox, Flezen & FileNext Video Opener</h1>
            </div>
            <MonitorPlay size={34} className="desktop-only" />
          </div>

          <p className="pdf-stacker-intro" style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 1.25rem' }}>
            Paste any TeraBox, Flezen, FileNext, or direct video link to inspect, queue, embed, or open cleanly.
          </p>

          {/* Main Link Bar */}
          <div className="reducer-panel video-link-bar-card">
            <form onSubmit={handleSubmit} className="video-link-form">
              <div className="video-link-input-wrap">
                <Link2 size={18} className="video-link-input-icon" />
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="Paste TeraBox (terabox.com/s/...), Flezen (flezen.com/s/...), FileNext, or direct MP4 link..."
                  aria-label="Paste video link"
                />
                {linkInput && (
                  <button
                    type="button"
                    className="video-input-clear-btn"
                    onClick={() => setLinkInput('')}
                    title="Clear input"
                    aria-label="Clear link"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="video-link-form-actions">
                <button
                  type="button"
                  className="pdf-remove-quick-btn video-paste-btn"
                  onClick={handlePasteFromClipboard}
                  title="Paste from clipboard and load"
                >
                  <ClipboardPaste size={16} />
                  <span>Paste</span>
                </button>

                <button type="submit" className="btn-primary video-open-submit-btn">
                  <Play size={16} />
                  <span>Open Video</span>
                </button>
              </div>
            </form>

            {/* Supported Platform Chips & Quick Tools */}
            <div className="video-platform-chips-row">
              <div className="video-platform-chips">
                <span className="video-platform-chip" style={{ color: PLATFORM_META.terabox.color, background: PLATFORM_META.terabox.bg }}>
                  <Film size={13} /> TeraBox / 1024tera
                </span>
                <span className="video-platform-chip" style={{ color: PLATFORM_META.flezen.color, background: PLATFORM_META.flezen.bg }}>
                  <Tv size={13} /> Flezen
                </span>
                <span className="video-platform-chip" style={{ color: PLATFORM_META.filenext.color, background: PLATFORM_META.filenext.bg }}>
                  <Video size={13} /> FileNext
                </span>
                <span className="video-platform-chip" style={{ color: PLATFORM_META.direct.color, background: PLATFORM_META.direct.bg }}>
                  <Sparkles size={13} /> MP4 / WebM / Stream
                </span>
              </div>

              <div className="video-quick-meta-actions">
                <button
                  type="button"
                  className="pdf-remove-quick-btn"
                  onClick={() => setShowBatchModal(true)}
                >
                  <Plus size={14} />
                  <span>Batch Paste Links</span>
                </button>
                <button
                  type="button"
                  className={`pdf-remove-quick-btn ${resolverEndpoint ? 'active' : ''}`}
                  onClick={() => setShowResolverSettings((v) => !v)}
                >
                  <Sliders size={14} />
                  <span>Stream Resolver</span>
                </button>
              </div>
            </div>

            {showResolverSettings && (
              <div className="video-resolver-drawer">
                <div className="video-resolver-header">
                  <strong>Optional Custom Stream Resolver API</strong>
                  <span>
                    Cloud hosts (TeraBox, Flezen, FileNext) return share webpages rather than raw `.mp4` streams. Connect your own resolver API or local server to auto-extract direct streams.
                  </span>
                </div>
                <div className="video-resolver-row">
                  <input
                    type="url"
                    value={resolverEndpoint}
                    onChange={(e) => setResolverEndpoint(e.target.value)}
                    placeholder="e.g. http://localhost:3001/resolve-video?url={url}"
                  />
                  {resolverEndpoint && (
                    <button
                      type="button"
                      className="pdf-remove-quick-btn"
                      onClick={() => setResolverEndpoint('')}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="reducer-error pdf-remove-alert-box" style={{ marginTop: '0.75rem' }}>
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {statusMsg && (
              <div className="video-status-banner">
                <CheckCircle2 size={15} />
                <span>{statusMsg}</span>
              </div>
            )}
          </div>

          {/* Workspace Layout: Sidebar Queue + Cinema Stage */}
          <div className={`video-workspace-layout ${theaterMode ? 'theater' : ''}`}>
            {/* Left Sidebar: Saved Queue & Link Info */}
            {!theaterMode && (
              <aside className="video-sidebar">
                {/* Active Link Details Card */}
                {activeEntry && (
                  <div className="reducer-panel pdf-remove-card">
                    <div className="video-active-meta-head">
                      <span
                        className="video-platform-pill"
                        style={{
                          color: activePlatformInfo.color,
                          background: activePlatformInfo.bg,
                        }}
                      >
                        {activePlatformInfo.label}
                      </span>
                      {activeEntry.shareId && (
                        <code className="video-share-id" title={activeEntry.shareId}>
                          ID: {activeEntry.shareId.slice(0, 14)}{activeEntry.shareId.length > 14 ? '…' : ''}
                        </code>
                      )}
                    </div>

                    <div className="video-active-title-row">
                      <strong title={activeEntry.title}>{activeEntry.title}</strong>
                      <span title={activeEntry.url}>{activeEntry.host}</span>
                    </div>

                    {/* Quick Open Actions */}
                    <div className="video-launcher-grid">
                      <button
                        type="button"
                        className="btn-primary video-action-full"
                        onClick={() => openInNewTab(activeEntry.url)}
                      >
                        <ExternalLink size={15} />
                        <span>Open Original Page</span>
                      </button>

                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        onClick={() => openPopoutWindow(activeEntry.url)}
                      >
                        <Maximize2 size={14} />
                        <span>Popout Window</span>
                      </button>

                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        onClick={() => openInVlc(activeEntry.streamUrl || activeEntry.url)}
                        title="Open with VLC Desktop/Mobile App"
                      >
                        <Tv size={14} />
                        <span>Open in VLC</span>
                      </button>

                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        onClick={() => copyText(activeEntry.url, 'active-url')}
                      >
                        {copiedKey === 'active-url' ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedKey === 'active-url' ? 'Copied!' : 'Copy Link'}</span>
                      </button>
                    </div>

                    {/* TeraBox Mirror Switcher */}
                    {activeEntry.alternates?.length > 0 && (
                      <div className="video-mirrors-box">
                        <span className="video-mirrors-label">
                          <Globe size={12} /> Try Mirror Domains:
                        </span>
                        <div className="video-mirrors-list">
                          {activeEntry.alternates.map((alt) => (
                            <button
                              key={alt.url}
                              type="button"
                              className="video-mirror-btn"
                              onClick={() => {
                                setLinkInput(alt.url);
                                loadVideoLink(alt.url, { title: activeEntry.title });
                              }}
                            >
                              {alt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Queue / Saved Links Card */}
                <div className="reducer-panel pdf-remove-card video-queue-card">
                  <div className="video-queue-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <ListVideo size={17} style={{ color: 'var(--primary)' }} />
                      <h3 className="pdf-remove-section-title" style={{ margin: 0 }}>
                        Video Queue ({savedLinks.length})
                      </h3>
                    </div>
                    {savedLinks.length > 0 && (
                      <button
                        type="button"
                        className="video-clear-all-btn"
                        onClick={() => {
                          setSavedLinks([]);
                          setActiveEntry(null);
                        }}
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  {/* Filter Tabs */}
                  <div className="video-filter-pills">
                    {[
                      ['all', 'All'],
                      ['terabox', 'TeraBox'],
                      ['flezen', 'Flezen'],
                      ['filenext', 'FileNext'],
                      ['direct', 'Direct'],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={filterPlatform === id ? 'active' : ''}
                        onClick={() => setFilterPlatform(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {savedLinks.length > 3 && (
                    <div className="video-queue-search">
                      <Search size={14} />
                      <input
                        type="search"
                        value={historyQuery}
                        onChange={(e) => setHistoryQuery(e.target.value)}
                        placeholder="Search saved links..."
                      />
                    </div>
                  )}

                  {filteredLinks.length === 0 ? (
                    <div className="video-queue-empty">
                      <Film size={24} opacity={0.4} />
                      <p>No links in this list yet.</p>
                      <span>Paste any TeraBox, Flezen, or FileNext link above to save it here automatically.</span>
                    </div>
                  ) : (
                    <div className="video-queue-list">
                      {filteredLinks.map((item) => {
                        const meta = PLATFORM_META[item.platform] || PLATFORM_META.other;
                        const isActive = activeEntry?.url === item.url;
                        return (
                          <div
                            key={item.id}
                            className={`video-queue-item ${isActive ? 'active' : ''}`}
                            onClick={() => {
                              if (editingId === item.id) return;
                              setLinkInput(item.url);
                              loadVideoLink(item.url, { title: item.title, streamUrl: item.streamUrl });
                            }}
                          >
                            <div className="video-queue-item-top">
                              <span
                                className="video-platform-dot"
                                style={{ background: meta.color }}
                                title={meta.label}
                              />
                              {editingId === item.id ? (
                                <input
                                  type="text"
                                  className="video-rename-input"
                                  value={editingTitle}
                                  autoFocus
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setEditingTitle(e.target.value)}
                                  onBlur={() => saveRename(item.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveRename(item.id);
                                    if (e.key === 'Escape') setEditingId(null);
                                  }}
                                />
                              ) : (
                                <strong title={item.title}>{item.title}</strong>
                              )}
                              <div className="video-queue-item-actions" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  title="Rename"
                                  onClick={() => {
                                    setEditingId(item.id);
                                    setEditingTitle(item.title);
                                  }}
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  type="button"
                                  title="Open in new tab"
                                  onClick={() => openInNewTab(item.url)}
                                >
                                  <ExternalLink size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="danger"
                                  title="Remove"
                                  onClick={() => deleteSavedItem(item.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                            <span className="video-queue-item-url">{item.url}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>
            )}

            {/* Right Main Cinema Stage */}
            <section className="reducer-panel video-stage-panel" ref={stageRef}>
              {/* Stage Top Controls */}
              <div className="video-stage-toolbar">
                <div className="video-mode-tabs">
                  <button
                    type="button"
                    className={effectiveMode === 'player' ? 'active' : ''}
                    onClick={() => setViewMode('player')}
                    disabled={!activeEntry}
                    title="Play direct or resolved stream in HTML5 player"
                  >
                    <Play size={14} />
                    <span>HTML5 Player</span>
                  </button>
                  <button
                    type="button"
                    className={effectiveMode === 'embed' ? 'active' : ''}
                    onClick={() => setViewMode('embed')}
                    disabled={!activeEntry}
                    title="Attempt to preview share page in embedded frame"
                  >
                    <MonitorPlay size={14} />
                    <span>Embed Frame</span>
                  </button>
                  <button
                    type="button"
                    className={effectiveMode === 'launcher' ? 'active' : ''}
                    onClick={() => setViewMode('launcher')}
                    disabled={!activeEntry}
                    title="Open link options and launcher card"
                  >
                    <ExternalLink size={14} />
                    <span>Launcher</span>
                  </button>
                </div>

                <div className="video-stage-nav">
                  {filteredLinks.length > 1 && (
                    <div className="video-prev-next-group">
                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        disabled={activeQueueIndex <= 0}
                        onClick={() => playAdjacent(-1)}
                        title="Previous queued video"
                      >
                        <ChevronLeft size={15} />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        disabled={activeQueueIndex === -1 || activeQueueIndex >= filteredLinks.length - 1}
                        onClick={() => playAdjacent(1)}
                        title="Next queued video"
                      >
                        <span>Next</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  )}

                  {activeEntry && (
                    <button
                      type="button"
                      className="pdf-remove-quick-btn"
                      onClick={() => setTheaterMode((v) => !v)}
                      title={theaterMode ? 'Exit theater mode' : 'Expand theater mode'}
                    >
                      {theaterMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                      <span className="desktop-only-label">{theaterMode ? 'Compact' : 'Theater'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Cinema Viewport */}
              {!activeEntry ? (
                <div className="video-stage-empty">
                  <div className="video-stage-empty-icon">
                    <Video size={38} />
                  </div>
                  <h2>Ready to Open Your Cloud Video</h2>
                  <p>
                    Paste a <strong>TeraBox</strong>, <strong>Flezen</strong>, <strong>FileNext</strong>, or direct video link in the box above to load it here.
                  </p>
                  <div className="video-supported-examples">
                    <div>
                      <strong>TeraBox</strong>
                      <code>https://1024terabox.com/s/...</code>
                    </div>
                    <div>
                      <strong>Flezen</strong>
                      <code>https://flezen.com/s/...</code>
                    </div>
                    <div>
                      <strong>FileNext</strong>
                      <code>https://filenext.com/...</code>
                    </div>
                  </div>
                </div>
              ) : effectiveMode === 'player' ? (
                <div className="video-player-container">
                  {activeEntry.streamUrl ? (
                    <>
                      <div className="video-html5-wrap">
                        <video
                          ref={videoRef}
                          key={activeEntry.streamUrl}
                          src={activeEntry.streamUrl}
                          controls
                          playsInline
                          loop={isLoop}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                          onLoadedMetadata={(e) => {
                            setDuration(e.currentTarget.duration);
                            e.currentTarget.playbackRate = playbackRate;
                          }}
                          onError={() =>
                            setPlayerError(
                              'This URL could not be streamed directly inside <video>. It may be an HTML share page, expired token, or unsupported codec—try "Open Original Page" or "Embed Frame".'
                            )
                          }
                        />
                      </div>

                      {/* Pro Custom Control Strip */}
                      <div className="video-pro-controls">
                        <div className="video-pro-left">
                          <button type="button" onClick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
                            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                          </button>
                          <button type="button" onClick={() => seekBy(-10)} title="Rewind 10s">
                            <RotateCcw size={15} />
                            <span>10s</span>
                          </button>
                          <button type="button" onClick={() => seekBy(10)} title="Forward 10s">
                            <RotateCw size={15} />
                            <span>10s</span>
                          </button>
                          <button type="button" onClick={toggleMute} title={isMuted ? 'Unmute' : 'Mute'}>
                            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                          </button>
                          <span className="video-time-readout">
                            {formatTime(currentTime)} / {formatTime(duration)}
                          </span>
                        </div>

                        <div className="video-pro-right">
                          <div className="video-speed-group" role="group" aria-label="Playback speed">
                            {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                              <button
                                key={rate}
                                type="button"
                                className={playbackRate === rate ? 'active' : ''}
                                onClick={() => changeSpeed(rate)}
                              >
                                {rate}x
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            className={isLoop ? 'active' : ''}
                            onClick={() => setIsLoop((v) => !v)}
                            title="Toggle Loop"
                          >
                            <Repeat size={15} />
                          </button>
                          <button type="button" onClick={togglePiP} title="Picture-in-Picture">
                            <PictureInPicture2 size={15} />
                          </button>
                          <button type="button" onClick={toggleFullscreen} title="Fullscreen">
                            <Maximize2 size={15} />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="video-no-direct-stream">
                      <Film size={32} style={{ color: activePlatformInfo.color }} />
                      <h3>Direct Stream URL Required for HTML5 Player</h3>
                      <p>
                        <strong>{activePlatformInfo.label}</strong> share URLs load a web player page rather than a raw <code>.mp4</code> file.
                        Paste a direct CDN/stream URL below, or switch to <strong>Embed Frame</strong> / <strong>Open Original Page</strong>.
                      </p>
                    </div>
                  )}

                  {playerError && (
                    <div className="reducer-error pdf-remove-alert-box" style={{ marginTop: '0.65rem' }}>
                      <AlertCircle size={15} />
                      <span>{playerError}</span>
                    </div>
                  )}
                </div>
              ) : effectiveMode === 'embed' ? (
                <div className="video-embed-container">
                  <div className="video-embed-notice">
                    <div className="video-embed-notice-text">
                      <ShieldCheck size={16} style={{ color: activePlatformInfo.color, flexShrink: 0 }} />
                      <span>
                        Attempting inline frame for <strong>{activeEntry.host}</strong>. If the host blocks embedding or shows a blank box, use the direct launch buttons:
                      </span>
                    </div>
                    <div className="video-embed-notice-actions">
                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        onClick={() => setIframeKey((k) => k + 1)}
                      >
                        <RefreshCw size={13} />
                        <span>Reload</span>
                      </button>
                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        onClick={() => openPopoutWindow(activeEntry.url)}
                      >
                        <Maximize2 size={13} />
                        <span>Popout</span>
                      </button>
                      <button
                        type="button"
                        className="btn-primary video-notice-open-btn"
                        onClick={() => openInNewTab(activeEntry.url)}
                      >
                        <ExternalLink size={13} />
                        <span>Open Tab</span>
                      </button>
                    </div>
                  </div>

                  <div className="video-iframe-wrap">
                    <iframe
                      key={`${activeEntry.url}-${iframeKey}`}
                      src={activeEntry.url}
                      title={activeEntry.title}
                      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                      allowFullScreen
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              ) : (
                <div className="video-launcher-stage">
                  <div className="video-launcher-badge" style={{ color: activePlatformInfo.color, background: activePlatformInfo.bg }}>
                    {activePlatformInfo.label} Video Ready
                  </div>
                  <h3>{activeEntry.title}</h3>
                  <p className="video-launcher-url">{activeEntry.url}</p>
                  <div className="video-launcher-buttons">
                    <button type="button" className="btn-primary" onClick={() => openInNewTab(activeEntry.url)}>
                      <ExternalLink size={17} />
                      <span>Open in New Tab</span>
                    </button>
                    <button type="button" className="pdf-remove-quick-btn" onClick={() => openPopoutWindow(activeEntry.url)}>
                      <Maximize2 size={16} />
                      <span>Open Popout Player</span>
                    </button>
                    <button
                      type="button"
                      className="pdf-remove-quick-btn"
                      onClick={() => openInVlc(activeEntry.streamUrl || activeEntry.url)}
                    >
                      <Tv size={16} />
                      <span>Launch in VLC</span>
                    </button>
                    <button
                      type="button"
                      className="pdf-remove-quick-btn"
                      onClick={() => copyText(activeEntry.url, 'launcher-copy')}
                    >
                      {copiedKey === 'launcher-copy' ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copiedKey === 'launcher-copy' ? 'Copied' : 'Copy URL'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Direct Stream Attachment Bar */}
              {activeEntry && (
                <form className="video-direct-stream-bar" onSubmit={handleApplyDirectStream}>
                  <div className="video-direct-stream-label">
                    <Play size={14} />
                    <span>Direct Stream URL (optional):</span>
                  </div>
                  <input
                    type="url"
                    value={directStreamInput}
                    onChange={(e) => setDirectStreamInput(e.target.value)}
                    placeholder="Paste resolved .mp4 / CDN stream link to play directly inside the HTML5 player..."
                  />
                  <div className="video-direct-stream-actions">
                    <button type="submit" className="pdf-remove-quick-btn">
                      <Play size={14} />
                      <span>Load Stream</span>
                    </button>
                    {resolverEndpoint.trim() && (
                      <button
                        type="button"
                        className="pdf-remove-quick-btn"
                        disabled={isResolving}
                        onClick={() => tryResolveUrl(activeEntry.url, activeEntry.id)}
                      >
                        <RefreshCw size={14} className={isResolving ? 'spin' : ''} />
                        <span>{isResolving ? 'Resolving...' : 'Resolve via API'}</span>
                      </button>
                    )}
                  </div>
                </form>
              )}

              {resolveNote && (
                <p className="video-resolve-note">{resolveNote}</p>
              )}
            </section>
          </div>
        </section>
      </main>

      {/* Batch Import Modal */}
      {showBatchModal && (
        <div className="pdf-draw-modal-backdrop" onClick={() => setShowBatchModal(false)}>
          <div className="pdf-organize-modal-card video-batch-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pdf-organize-modal-header">
              <strong>Batch Import Video Links</strong>
              <button type="button" className="icon-btn" onClick={() => setShowBatchModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="video-batch-modal-body">
              <p>
                Paste multiple TeraBox, Flezen, FileNext, or direct video links below (or paste an entire message containing links—we will extract every URL automatically).
              </p>
              <textarea
                rows={7}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                placeholder={`https://1024terabox.com/s/1Example...\nhttps://flezen.com/s/Example...\nhttps://filenext.com/Example...`}
              />
              <div className="video-batch-modal-footer">
                <button type="button" className="pdf-remove-quick-btn" onClick={() => setShowBatchModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn-primary" onClick={handleBatchAdd}>
                  <Plus size={16} />
                  <span>Add All to Queue</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CloudVideoPlayerPage;
