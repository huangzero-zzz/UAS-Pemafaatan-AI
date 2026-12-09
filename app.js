(() => {
  'use strict';

  const STORAGE_KEY = 'consynstruct_state_v1';
  const CHANNEL_NAME = 'consynstruct_live_channel_v1';
  const API_URL = 'api.php';

  let state = null;
  let serverAvailable = false;
  let serverVersion = 0;
  let activeActor = 'company:comp-1'; // 'company:comp-1' | 'vendor:vend-1' | 'all:admin'
  let activeTab = 'stok';
  let activeChatCollabId = 'kolab-1';
  let refreshTimerId = null;
  let lastSyncDate = new Date();

  const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

  function nowIso() {
    return new Date().toISOString();
  }

  function minutesAgoIso(mins) {
    return new Date(Date.now() - mins * 60000).toISOString();
  }

  function createInitialState() {
    return {
      companies: [
        { id: 'comp-1', name: 'PT Karya Konstruksi Nusantara', city: 'Jakarta & Cikarang' },
        { id: 'comp-2', name: 'PT Graha Infrastruktur Mandiri', city: 'Surabaya' }
      ],
      vendors: [
        { id: 'vend-1', name: 'CV Baja Perkasa Utama', specialty: 'Besi Beton & Baja Struktural', phone: '0812-8800-1122' },
        { id: 'vend-2', name: 'PT Semen & Beton Jaya', specialty: 'Semen Portland & Mortar', phone: '0811-9044-3311' },
        { id: 'vend-3', name: 'UD Kayu & Bekisting Nusantara', specialty: 'Triplek Cor & Perancah', phone: '0813-7722-5599' },
        { id: 'vend-4', name: 'PT Mekanikal Pipa Sentosa', specialty: 'Pipa PVC, HDPE & Kabel', phone: '0815-6633-4400' }
      ],
      collaborations: [
        {
          id: 'kolab-1',
          companyId: 'comp-1',
          vendorId: 'vend-1',
          projectName: 'Proyek Tol JORR Seksi 3 & Struktur Utama',
          sla: 'Maks. 4 Jam (Darurat)',
          autoAlert: true,
          status: 'Aktif'
        },
        {
          id: 'kolab-2',
          companyId: 'comp-1',
          vendorId: 'vend-2',
          projectName: 'Pengecoran Apartemen Sudirman Tower B',
          sla: 'Maks. 6 Jam',
          autoAlert: true,
          status: 'Aktif'
        },
        {
          id: 'kolab-3',
          companyId: 'comp-1',
          vendorId: 'vend-3',
          projectName: 'Bekisting & Gudang Pusat Cikarang',
          sla: 'Maks. 12 Jam',
          autoAlert: true,
          status: 'Aktif'
        },
        {
          id: 'kolab-4',
          companyId: 'comp-2',
          vendorId: 'vend-4',
          projectName: 'Instalasi Drainase & MEP Kawasan Surabaya',
          sla: 'Maks. 8 Jam',
          autoAlert: true,
          status: 'Aktif'
        }
      ],
      materials: [
        {
          id: 'mat-1',
          sku: 'MAT-BSI-01',
          name: 'Besi Beton Ulir D16 SNI (12m)',
          category: 'Struktur & Besi',
          collabId: 'kolab-1',
          warehouse: 'Site Proyek Tol JORR Seksi 3',
          stock: 28,
          minStock: 80,
          maxStock: 400,
          unit: 'Batang',
          dailyUsage: 22,
          updatedAt: minutesAgoIso(4)
        },
        {
          id: 'mat-2',
          sku: 'MAT-SMN-02',
          name: 'Semen Portland Tipe I (50 kg)',
          category: 'Semen & Beton',
          collabId: 'kolab-2',
          warehouse: 'Site Proyek Apartemen Sudirman',
          stock: 65,
          minStock: 100,
          maxStock: 500,
          unit: 'Sak',
          dailyUsage: 35,
          updatedAt: minutesAgoIso(9)
        },
        {
          id: 'mat-3',
          sku: 'MAT-KYU-03',
          name: 'Triplek Cor Phenolic 18mm',
          category: 'Bekisting & Kayu',
          collabId: 'kolab-3',
          warehouse: 'Gudang Pusat Cikarang',
          stock: 18,
          minStock: 45,
          maxStock: 200,
          unit: 'Lembar',
          dailyUsage: 10,
          updatedAt: minutesAgoIso(14)
        },
        {
          id: 'mat-4',
          sku: 'MAT-BSI-04',
          name: 'Baja WF 250x125x6x9mm (12m)',
          category: 'Struktur & Besi',
          collabId: 'kolab-1',
          warehouse: 'Gudang Pusat Cikarang',
          stock: 140,
          minStock: 40,
          maxStock: 200,
          unit: 'Batang',
          dailyUsage: 8,
          updatedAt: minutesAgoIso(22)
        },
        {
          id: 'mat-5',
          sku: 'MAT-SMN-05',
          name: 'Mortar Perekat Bata Ringan (40 kg)',
          category: 'Semen & Beton',
          collabId: 'kolab-2',
          warehouse: 'Site Proyek Apartemen Sudirman',
          stock: 210,
          minStock: 75,
          maxStock: 350,
          unit: 'Sak',
          dailyUsage: 20,
          updatedAt: minutesAgoIso(35)
        },
        {
          id: 'mat-6',
          sku: 'MAT-KYU-06',
          name: 'Pipa Scaffolding Galvanis 4m',
          category: 'Bekisting & Kayu',
          collabId: 'kolab-3',
          warehouse: 'Site Proyek Tol JORR Seksi 3',
          stock: 92,
          minStock: 30,
          maxStock: 150,
          unit: 'Unit',
          dailyUsage: 5,
          updatedAt: minutesAgoIso(40)
        },
        {
          id: 'mat-7',
          sku: 'MAT-MEP-07',
          name: 'Pipa HDPE 4 Inch PN-10 (6m)',
          category: 'MEP & Pipa',
          collabId: 'kolab-4',
          warehouse: 'Gudang Material Surabaya',
          stock: 14,
          minStock: 35,
          maxStock: 160,
          unit: 'Batang',
          dailyUsage: 7,
          updatedAt: minutesAgoIso(6)
        },
        {
          id: 'mat-8',
          sku: 'MAT-MEP-08',
          name: 'Kabel NYY 4x16mm Tembaga',
          category: 'MEP & Pipa',
          collabId: 'kolab-4',
          warehouse: 'Gudang Material Surabaya',
          stock: 480,
          minStock: 150,
          maxStock: 800,
          unit: 'Meter',
          dailyUsage: 40,
          updatedAt: minutesAgoIso(50)
        }
      ],
      notifications: [
        {
          id: 'notif-1',
          type: 'shortage',
          severity: 'critical',
          title: 'KEKURANGAN STOK KRITIS: Besi Beton Ulir D16 SNI (12m)',
          message: 'Stok di Site Proyek Tol JORR Seksi 3 tersisa 28 Batang (batas minimum 80 Batang). Estimasi habis dalam 1 hari kerja.',
          collabId: 'kolab-1',
          companyId: 'comp-1',
          vendorId: 'vend-1',
          materialId: 'mat-1',
          recipients: ['PT Karya Konstruksi Nusantara', 'CV Baja Perkasa Utama'],
          acknowledgedByCompany: false,
          acknowledgedByVendor: false,
          readBy: [],
          createdAt: minutesAgoIso(4)
        },
        {
          id: 'notif-2',
          type: 'shortage',
          severity: 'warning',
          title: 'STOK HAMPIR HABIS: Semen Portland Tipe I (50 kg)',
          message: 'Stok di Site Proyek Apartemen Sudirman tersisa 65 Sak (batas minimum 100 Sak). Mohon vendor jadwalkan pengiriman.',
          collabId: 'kolab-2',
          companyId: 'comp-1',
          vendorId: 'vend-2',
          materialId: 'mat-2',
          recipients: ['PT Karya Konstruksi Nusantara', 'PT Semen & Beton Jaya'],
          acknowledgedByCompany: true,
          acknowledgedByVendor: false,
          readBy: [],
          createdAt: minutesAgoIso(9)
        },
        {
          id: 'notif-3',
          type: 'shortage',
          severity: 'critical',
          title: 'KEKURANGAN STOK KRITIS: Pipa HDPE 4 Inch PN-10 (6m)',
          message: 'PT Graha Infrastruktur Mandiri mengalami kekurangan stok di Gudang Material Surabaya (tersisa 14 Batang dari min. 35 Batang).',
          collabId: 'kolab-4',
          companyId: 'comp-2',
          vendorId: 'vend-4',
          materialId: 'mat-7',
          recipients: ['PT Graha Infrastruktur Mandiri', 'PT Mekanikal Pipa Sentosa'],
          acknowledgedByCompany: false,
          acknowledgedByVendor: false,
          readBy: [],
          createdAt: minutesAgoIso(6)
        }
      ],
      messages: {
        'kolab-1': [
          {
            id: 'msg-1',
            senderType: 'system',
            senderName: 'Sistem Peringatan Consynstruct',
            text: 'Notifikasi otomatis terkirim ke kedua pihak: Besi Beton Ulir D16 SNI (12m) di Site Proyek Tol JORR Seksi 3 tersisa 28 Batang (Kritis).',
            createdAt: minutesAgoIso(5)
          },
          {
            id: 'msg-2',
            senderType: 'company',
            senderId: 'comp-1',
            senderName: 'PT Karya Konstruksi Nusantara',
            text: 'Halo tim CV Baja Perkasa, stok Besi D16 kami di Tol JORR tinggal 28 batang. Bisa dibantu kirim 200 batang hari ini?',
            createdAt: minutesAgoIso(3)
          },
          {
            id: 'msg-3',
            senderType: 'vendor',
            senderId: 'vend-1',
            senderName: 'CV Baja Perkasa Utama',
            text: 'Siap Pak, notifikasi sudah masuk di sistem kami. Unit truk sedang persiapan muat 200 batang, estimasi berangkat jam 13.00.',
            createdAt: minutesAgoIso(1)
          }
        ],
        'kolab-2': [
          {
            id: 'msg-4',
            senderType: 'system',
            senderName: 'Sistem Peringatan Consynstruct',
            text: 'Peringatan stok menipis: Semen Portland Tipe I (50 kg) tersisa 65 Sak di Site Proyek Apartemen Sudirman.',
            createdAt: minutesAgoIso(9)
          }
        ],
        'kolab-3': [
          {
            id: 'msg-5',
            senderType: 'system',
            senderName: 'Sistem Peringatan Consynstruct',
            text: 'Saluran kolaborasi aktif antara PT Karya Konstruksi Nusantara dan UD Kayu & Bekisting Nusantara.',
            createdAt: minutesAgoIso(25)
          }
        ],
        'kolab-4': [
          {
            id: 'msg-6',
            senderType: 'system',
            senderName: 'Sistem Peringatan Consynstruct',
            text: 'Peringatan stok kritis: Pipa HDPE 4 Inch PN-10 (6m) tersisa 14 Batang di Gudang Material Surabaya.',
            createdAt: minutesAgoIso(6)
          }
        ]
      },
      restockOrders: [
        {
          id: 'po-1',
          code: 'PO-KNS-2401',
          materialId: 'mat-1',
          collabId: 'kolab-1',
          qty: 200,
          priority: 'Darurat (Hari Ini)',
          note: 'Kirim ke gerbang barat Site Tol JORR Seksi 3',
          status: 'shipped',
          createdAt: minutesAgoIso(2)
        }
      ],
      activityLogs: [
        {
          id: 'log-1',
          type: 'out',
          materialName: 'Besi Beton Ulir D16 SNI (12m)',
          warehouse: 'Site Proyek Tol JORR Seksi 3',
          qty: 42,
          unit: 'Batang',
          actorName: 'PT Karya Konstruksi Nusantara',
          note: 'Pemakaian pembesian pier kolom P-12',
          createdAt: minutesAgoIso(4)
        },
        {
          id: 'log-2',
          type: 'out',
          materialName: 'Semen Portland Tipe I (50 kg)',
          warehouse: 'Site Proyek Apartemen Sudirman',
          qty: 55,
          unit: 'Sak',
          actorName: 'PT Karya Konstruksi Nusantara',
          note: 'Pengecoran slab lantai 7',
          createdAt: minutesAgoIso(9)
        }
      ]
    };
  }

  /* ================== HELPERS ================== */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatRelative(iso) {
    if (!iso) return '-';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 10) return 'Baru saja';
    if (diffSec < 60) return `${diffSec} dtk lalu`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins} mnt lalu`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} jam lalu`;
    return new Date(iso).toLocaleDateString('id-ID');
  }

  function getStockLevel(mat) {
    const criticalCutoff = Math.max(1, Math.floor(mat.minStock * 0.5));
    if (mat.stock <= 0 || mat.stock <= criticalCutoff) return 'kritis';
    if (mat.stock <= mat.minStock) return 'menipis';
    return 'aman';
  }

  function getStatusLabel(level) {
    if (level === 'kritis') return 'Kritis / Habis';
    if (level === 'menipis') return 'Hampir Habis';
    return 'Stok Aman';
  }

  function getCollab(collabId) {
    return state.collaborations.find((c) => c.id === collabId) || null;
  }

  function getCompany(companyId) {
    return state.companies.find((c) => c.id === companyId) || { id: companyId, name: 'Perusahaan' };
  }

  function getVendor(vendorId) {
    return state.vendors.find((v) => v.id === vendorId) || { id: vendorId, name: 'Vendor' };
  }

  function parseActor() {
    const [role, id] = activeActor.split(':');
    return { role, id };
  }

  function getActorDisplayName() {
    const { role, id } = parseActor();
    if (role === 'company') return getCompany(id).name;
    if (role === 'vendor') return getVendor(id).name;
    return 'Pengawas Kolaborasi (Semua Pihak)';
  }

  function isCollabVisibleToActor(collab) {
    if (!collab) return false;
    const { role, id } = parseActor();
    if (role === 'all') return true;
    if (role === 'company') return collab.companyId === id;
    if (role === 'vendor') return collab.vendorId === id;
    return true;
  }

  function isNotifVisibleToActor(notif) {
    const { role, id } = parseActor();
    if (role === 'all') return true;
    if (role === 'company') return notif.companyId === id;
    if (role === 'vendor') return notif.vendorId === id;
    return true;
  }

  function showToast(title, message, variant = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast-item ${variant}`;
    el.innerHTML = `<strong>${escapeHtml(title)}</strong><div style="margin-top:3px;opacity:.92">${escapeHtml(message)}</div>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 5200);
  }

  /* ================== PERSISTENCE & LIVE SYNC ================== */
  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore storage quota errors
    }
  }

  async function persistState(broadcastChange = true) {
    saveLocalOnly();
    lastSyncDate = new Date();
    updateLiveIndicator();

    if (broadcastChange && broadcast) {
      broadcast.postMessage({ type: 'state_updated', state });
    }

    if (serverAvailable) {
      try {
        const res = await fetch(`${API_URL}?action=save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: state })
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.version) {
            serverVersion = json.version;
          }
        }
      } catch (_) {
        // stay resilient if offline temporarily
      }
    }
  }

  async function loadInitialState() {
    try {
      const res = await fetch(`${API_URL}?action=state`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok) {
          serverAvailable = true;
          if (json.initialized && json.data) {
            state = json.data;
            serverVersion = json.version || 1;
            saveLocalOnly();
            return;
          }
          // Server ready but empty -> seed from localStorage or initial data
          const cached = localStorage.getItem(STORAGE_KEY);
          state = cached ? JSON.parse(cached) : createInitialState();
          await persistState(false);
          return;
        }
      }
    } catch (_) {
      serverAvailable = false;
    }

    // Fallback: localStorage
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      state = cached ? JSON.parse(cached) : createInitialState();
    } catch (_) {
      state = createInitialState();
    }
    saveLocalOnly();
  }

  async function syncFromRemote(manual = false) {
    if (serverAvailable) {
      try {
        const res = await fetch(`${API_URL}?action=state`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.ok && json.initialized && json.data) {
            if ((json.version || 0) > serverVersion) {
              serverVersion = json.version;
              state = json.data;
              saveLocalOnly();
              renderAll();
              if (manual) showToast('Sinkronisasi Berhasil', 'Data stok, notifikasi & chat diperbarui ke versi terbaru.', 'success');
            } else if (manual) {
              showToast('Sudah Up to Date', 'Data lokal dan server sudah sama persis.', 'success');
            }
          }
        }
      } catch (_) {
        if (manual) showToast('Mode Lokal Aktif', 'Sinkronisasi lintas-tab browser berjalan otomatis.', 'info');
      }
    } else if (manual) {
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) state = JSON.parse(cached);
      } catch (_) {
        // ignore
      }
      renderAll();
      showToast('Data Disegarkan', 'Tampilan stok, notifikasi & chat telah diperbarui.', 'success');
    }
    lastSyncDate = new Date();
    updateLiveIndicator();
  }

  function updateLiveIndicator() {
    const labelEl = document.getElementById('live-status-text');
    const timeEl = document.getElementById('live-last-sync');
    if (labelEl) {
      labelEl.textContent = serverAvailable ? 'LIVE SERVER • UP TO DATE' : 'LIVE BROWSER • UP TO DATE';
    }
    if (timeEl) {
      timeEl.textContent = `Sinkron ${lastSyncDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    }
  }

  function configureAutoRefresh() {
    if (refreshTimerId) {
      clearInterval(refreshTimerId);
      refreshTimerId = null;
    }
    const sel = document.getElementById('auto-refresh-select');
    const interval = sel ? Number(sel.value) : 3000;
    if (interval > 0) {
      refreshTimerId = setInterval(() => {
        syncFromRemote(false);
      }, interval);
    }
  }

  /* ================== CORE BUSINESS LOGIC ================== */
  function triggerDualPartyShortage(material, reasonNote = '') {
    const collab = getCollab(material.collabId);
    if (!collab) return;
    const company = getCompany(collab.companyId);
    const vendor = getVendor(collab.vendorId);
    const level = getStockLevel(material);
    if (level === 'aman') return;

    const isCritical = level === 'kritis';
    const runwayDays = material.dailyUsage > 0 ? Math.max(0, Math.floor(material.stock / material.dailyUsage)) : 0;
    const title = isCritical
      ? `KEKURANGAN STOK KRITIS: ${material.name}`
      : `STOK HAMPIR HABIS: ${material.name}`;

    const message = `${company.name} mengalami ${isCritical ? 'kekurangan stok kritis' : 'penipisan stok'} di ${material.warehouse}. Sisa ${material.stock} ${material.unit} (batas min. ${material.minStock} ${material.unit}, estimasi habis ${runwayDays} hari).${reasonNote ? ' Catatan: ' + reasonNote : ''}`;

    const notif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'shortage',
      severity: isCritical ? 'critical' : 'warning',
      title,
      message,
      collabId: collab.id,
      companyId: company.id,
      vendorId: vendor.id,
      materialId: material.id,
      recipients: [company.name, vendor.name],
      acknowledgedByCompany: false,
      acknowledgedByVendor: false,
      readBy: [],
      createdAt: nowIso()
    };

    state.notifications.unshift(notif);

    // Also push automated alert into collaboration chat thread
    if (!state.messages[collab.id]) state.messages[collab.id] = [];
    state.messages[collab.id].push({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderType: 'system',
      senderName: 'Sistem Peringatan Consynstruct',
      text: `🚨 Notifikasi Dua Pihak Terkirim ke ${company.name} & ${vendor.name}: ${material.name} (${material.sku}) di ${material.warehouse} tersisa ${material.stock} ${material.unit} (${getStatusLabel(level)}).`,
      createdAt: nowIso()
    });

    showToast(
      isCritical ? 'Notif Kekurangan Stok Terkirim!' : 'Peringatan Stok Menipis Terkirim!',
      `Pemberitahuan dikirim ke ${company.name} & ${vendor.name}.`,
      isCritical ? 'danger' : 'info'
    );
  }

  async function applyStockMovement(materialId, type, qty, note) {
    const mat = state.materials.find((m) => m.id === materialId);
    if (!mat || qty <= 0) return;

    const prevLevel = getStockLevel(mat);
    if (type === 'out') {
      mat.stock = Math.max(0, mat.stock - qty);
    } else {
      mat.stock = mat.stock + qty;
    }
    mat.updatedAt = nowIso();

    state.activityLogs.unshift({
      id: `log-${Date.now()}`,
      type,
      materialName: mat.name,
      warehouse: mat.warehouse,
      qty,
      unit: mat.unit,
      actorName: getActorDisplayName(),
      note: note || (type === 'out' ? 'Pemakaian material lapangan' : 'Penambahan stok gudang'),
      createdAt: nowIso()
    });

    const newLevel = getStockLevel(mat);
    const collab = getCollab(mat.collabId);

    if (type === 'out' && newLevel !== 'aman' && (collab?.autoAlert !== false)) {
      if (prevLevel === 'aman' || newLevel === 'kritis') {
        triggerDualPartyShortage(mat, note);
      }
    } else if (type === 'in') {
      showToast('Stok Diperbarui', `${mat.name} bertambah +${qty} ${mat.unit}. Total kini ${mat.stock} ${mat.unit}.`, 'success');
    }

    await persistState();
    renderAll();
  }

  async function sendManualDualNotification(materialId, severity, customMessage) {
    const mat = state.materials.find((m) => m.id === materialId);
    if (!mat) return;
    const collab = getCollab(mat.collabId);
    if (!collab) return;

    const company = getCompany(collab.companyId);
    const vendor = getVendor(collab.vendorId);

    const notif = {
      id: `notif-${Date.now()}`,
      type: 'manual',
      severity,
      title: `PEMBERITAHUAN DUA PIHAK: ${mat.name} (${mat.sku})`,
      message: `${customMessage} [Stok saat ini: ${mat.stock} ${mat.unit} di ${mat.warehouse}]`,
      collabId: collab.id,
      companyId: company.id,
      vendorId: vendor.id,
      materialId: mat.id,
      recipients: [company.name, vendor.name],
      acknowledgedByCompany: false,
      acknowledgedByVendor: false,
      readBy: [],
      createdAt: nowIso()
    };

    state.notifications.unshift(notif);

    if (!state.messages[collab.id]) state.messages[collab.id] = [];
    state.messages[collab.id].push({
      id: `msg-${Date.now()}`,
      senderType: 'system',
      senderName: `Peringatan dari ${getActorDisplayName()}`,
      text: `📢 Notifikasi Dua Pihak (${company.name} & ${vendor.name}): ${customMessage} — Material: ${mat.name} (Sisa ${mat.stock} ${mat.unit}).`,
      createdAt: nowIso()
    });

    await persistState();
    renderAll();
    showToast('Pemberitahuan Terkirim', `Notifikasi dikirim ke ${company.name} & ${vendor.name}.`, 'success');
  }

  async function sendChatMessage(collabId, text) {
    const collab = getCollab(collabId);
    if (!collab || !text.trim()) return;

    const { role, id } = parseActor();
    let senderType = 'company';
    let senderId = collab.companyId;
    let senderName = getCompany(collab.companyId).name;

    if (role === 'vendor') {
      senderType = 'vendor';
      senderId = id;
      senderName = getVendor(id).name;
    } else if (role === 'company') {
      senderType = 'company';
      senderId = id;
      senderName = getCompany(id).name;
    } else {
      senderType = 'company';
      senderId = collab.companyId;
      senderName = `${getCompany(collab.companyId).name} (via Pengawas)`;
    }

    if (!state.messages[collabId]) state.messages[collabId] = [];
    state.messages[collabId].push({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      senderType,
      senderId,
      senderName,
      text: text.trim(),
      createdAt: nowIso()
    });

    await persistState();
    renderChat();

    // Auto-respon vendor untuk simulasi dua arah yang interaktif bila aktif
    const autoReplyToggle = document.getElementById('toggle-auto-reply');
    if (autoReplyToggle && autoReplyToggle.checked && senderType === 'company') {
      const vendor = getVendor(collab.vendorId);
      const shortMats = state.materials.filter((m) => m.collabId === collabId && getStockLevel(m) !== 'aman');
      setTimeout(async () => {
        const lower = text.toLowerCase();
        let reply = `Terima kasih informasinya dari tim proyek. Kami (${vendor.name}) sudah mencatat koordinasi ini dan siap menindaklanjuti.`;
        if (lower.includes('eta') || lower.includes('kapan') || lower.includes('jam')) {
          reply = `Tim logistik ${vendor.name} siap memberangkatkan armada dalam ±2-3 jam menuju site Anda sesuai SLA (${collab.sla}).`;
        } else if (lower.includes('darurat') || lower.includes('kritis') || lower.includes('habis') || lower.includes('kurang')) {
          const itemNote = shortMats.length > 0 ? ` khususnya ${shortMats[0].name} (sisa ${shortMats[0].stock} ${shortMats[0].unit})` : '';
          reply = `Notifikasi kekurangan stok${itemNote} kami prioritaskan! Surat jalan & armada pengiriman darurat sedang disiapkan sekarang.`;
        } else if (lower.includes('terima') || lower.includes('tiba') || lower.includes('sampai')) {
          reply = `Baik Pak/Bu, terima kasih konfirmasinya. Senang dapat menjaga kelancaran proyek bersama!`;
        }

        if (!state.messages[collabId]) state.messages[collabId] = [];
        state.messages[collabId].push({
          id: `msg-${Date.now()}-auto`,
          senderType: 'vendor',
          senderId: vendor.id,
          senderName: vendor.name,
          text: reply,
          createdAt: nowIso()
        });
        await persistState();
        if (activeTab === 'chat' && activeChatCollabId === collabId) {
          renderChat();
        } else {
          renderBadges();
        }
      }, 1200);
    }
  }

  /* ================== RENDERING ================== */
  function populateActorSelect() {
    const sel = document.getElementById('active-actor-select');
    if (!sel) return;

    const options = [
      ...state.companies.map((c) => ({ value: `company:${c.id}`, label: `Perusahaan: ${c.name}` })),
      ...state.vendors.map((v) => ({ value: `vendor:${v.id}`, label: `Vendor: ${v.name}` })),
      { value: 'all:admin', label: 'Semua Pihak (Mode Pengawas)' }
    ];

    sel.innerHTML = options
      .map((opt) => `<option value="${escapeHtml(opt.value)}">${escapeHtml(opt.label)}</option>`)
      .join('');
    sel.value = activeActor;
  }

  function populateFilterDropdowns() {
    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    const visibleCollabIds = new Set(visibleCollabs.map((c) => c.id));
    const visibleMaterials = state.materials.filter((m) => visibleCollabIds.has(m.collabId));

    const gudangSel = document.getElementById('filter-gudang');
    const vendorSel = document.getElementById('filter-vendor');
    const katSel = document.getElementById('filter-kategori');

    const prevGudang = gudangSel.value;
    const prevVendor = vendorSel.value;
    const prevKat = katSel.value;

    const gudangs = [...new Set(visibleMaterials.map((m) => m.warehouse))];
    gudangSel.innerHTML = `<option value="all">Semua Gudang / Site Proyek</option>` +
      gudangs.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
    if (gudangs.includes(prevGudang)) gudangSel.value = prevGudang;

    const vendorIds = [...new Set(visibleCollabs.map((c) => c.vendorId))];
    vendorSel.innerHTML = `<option value="all">Semua Vendor Mitra</option>` +
      vendorIds.map((vid) => `<option value="${escapeHtml(vid)}">${escapeHtml(getVendor(vid).name)}</option>`).join('');
    if (vendorIds.includes(prevVendor)) vendorSel.value = prevVendor;

    const cats = [...new Set(visibleMaterials.map((m) => m.category))];
    katSel.innerHTML = `<option value="all">Semua Kategori Konstruksi</option>` +
      cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (cats.includes(prevKat)) katSel.value = prevKat;
  }

  function renderBadgesAndBanner() {
    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    const visibleCollabIds = new Set(visibleCollabs.map((c) => c.id));
    const visibleMaterials = state.materials.filter((m) => visibleCollabIds.has(m.collabId));

    const criticalCount = visibleMaterials.filter((m) => getStockLevel(m) === 'kritis').length;
    const lowCount = visibleMaterials.filter((m) => getStockLevel(m) === 'menipis').length;
    const shortageList = visibleMaterials.filter((m) => getStockLevel(m) !== 'aman');

    const visibleNotifs = state.notifications.filter(isNotifVisibleToActor);
    const unreadNotifs = visibleNotifs.filter((n) => !n.readBy.includes(activeActor));

    document.getElementById('header-notif-badge').textContent = unreadNotifs.length;
    document.getElementById('tab-badge-kritis').textContent = criticalCount + lowCount;
    document.getElementById('tab-badge-kolab').textContent = visibleCollabs.length;
    document.getElementById('tab-badge-notif').textContent = visibleNotifs.length;

    const totalMsgs = visibleCollabs.reduce((sum, c) => sum + (state.messages[c.id]?.length || 0), 0);
    document.getElementById('tab-badge-chat').textContent = totalMsgs;

    // KPI Cards
    const warehousesCount = new Set(visibleMaterials.map((m) => m.warehouse)).size;
    const pendingRestock = state.restockOrders.filter((po) => visibleCollabIds.has(po.collabId) && po.status !== 'received').length;

    document.getElementById('kpi-total-sku').textContent = visibleMaterials.length;
    document.getElementById('kpi-total-gudang').textContent = `${warehousesCount} lokasi gudang/site terpantau real-time`;
    document.getElementById('kpi-kritis').textContent = criticalCount;
    document.getElementById('kpi-menipis').textContent = lowCount;
    document.getElementById('kpi-kolab-aktif').textContent = visibleCollabs.length;
    document.getElementById('kpi-restock-pending').textContent = `${pendingRestock} order restock sedang diproses`;

    // Shortage Banner
    const banner = document.getElementById('shortage-alert-banner');
    const bannerDesc = document.getElementById('shortage-banner-desc');
    if (shortageList.length > 0) {
      banner.classList.remove('hidden');
      const first = shortageList[0];
      const c = getCollab(first.collabId);
      const compName = c ? getCompany(c.companyId).name : '';
      const vendName = c ? getVendor(c.vendorId).name : '';
      bannerDesc.textContent = `${shortageList.length} material perlu perhatian (${criticalCount} kritis, ${lowCount} hampir habis). Contoh: ${first.name} di ${compName} (Vendor: ${vendName}) tersisa ${first.stock} ${first.unit}. Pemberitahuan telah dikirim ke kedua pihak.`;
    } else {
      banner.classList.add('hidden');
    }

    renderNotifPopover(visibleNotifs);
  }

  function renderNotifPopover(visibleNotifs) {
    const list = document.getElementById('notif-popover-list');
    const sub = document.getElementById('notif-popover-sub');
    if (!list) return;

    const unreadCount = visibleNotifs.filter((n) => !n.readBy.includes(activeActor)).length;
    sub.textContent = `${unreadCount} belum dibaca • Notifikasi Perusahaan ↔ Vendor`;

    if (visibleNotifs.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding:18px">Belum ada notifikasi.</div>`;
      return;
    }

    list.innerHTML = visibleNotifs.slice(0, 6).map((n) => {
      const isUnread = !n.readBy.includes(activeActor);
      return `
        <div class="notif-popover-item ${isUnread ? 'unread' : ''}">
          <div style="font-weight:700;font-size:0.81rem">${escapeHtml(n.title)}</div>
          <div style="font-size:0.77rem;color:#475569;margin:4px 0">${escapeHtml(n.message)}</div>
          <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:#64748b">
            <span>Penerima: Kedua Pihak</span>
            <span>${formatRelative(n.createdAt)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderBadges() {
    renderBadgesAndBanner();
  }

  function renderStockTable() {
    const tbody = document.getElementById('stock-table-body');
    const emptyEl = document.getElementById('stock-empty-state');
    if (!tbody) return;

    const q = (document.getElementById('filter-search').value || '').trim().toLowerCase();
    const fGudang = document.getElementById('filter-gudang').value;
    const fVendor = document.getElementById('filter-vendor').value;
    const fKat = document.getElementById('filter-kategori').value;
    const fStatus = document.getElementById('filter-status').value;

    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    const visibleCollabIds = new Set(visibleCollabs.map((c) => c.id));

    const filtered = state.materials
      .filter((m) => visibleCollabIds.has(m.collabId))
      .filter((m) => {
        const collab = getCollab(m.collabId);
        const comp = collab ? getCompany(collab.companyId) : null;
        const vend = collab ? getVendor(collab.vendorId) : null;
        const level = getStockLevel(m);

        if (fGudang !== 'all' && m.warehouse !== fGudang) return false;
        if (fVendor !== 'all' && collab?.vendorId !== fVendor) return false;
        if (fKat !== 'all' && m.category !== fKat) return false;
        if (fStatus === 'attention' && level === 'aman') return false;
        if (fStatus !== 'all' && fStatus !== 'attention' && level !== fStatus) return false;

        if (q) {
          const hay = `${m.sku} ${m.name} ${m.category} ${m.warehouse} ${comp?.name || ''} ${vend?.name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { kritis: 0, menipis: 1, aman: 2 };
        return rank[getStockLevel(a)] - rank[getStockLevel(b)];
      });

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');

    tbody.innerHTML = filtered.map((m) => {
      const collab = getCollab(m.collabId);
      const comp = collab ? getCompany(collab.companyId) : { name: '-' };
      const vend = collab ? getVendor(collab.vendorId) : { name: '-' };
      const level = getStockLevel(m);
      const pct = Math.min(100, Math.round((m.stock / Math.max(1, m.maxStock)) * 100));
      const runway = m.dailyUsage > 0 ? Math.max(0, Math.floor(m.stock / m.dailyUsage)) : 0;

      return `
        <tr class="row-${level}">
          <td>
            <span class="sku-code">${escapeHtml(m.sku)}</span>
            <div class="mat-title">${escapeHtml(m.name)}</div>
            <div class="mat-cat">${escapeHtml(m.category)} • Update ${formatRelative(m.updatedAt)}</div>
          </td>
          <td>
            <div class="collab-pair">
              <span class="collab-company">${escapeHtml(comp.name)}</span>
              <span class="collab-vendor">↔ ${escapeHtml(vend.name)}</span>
            </div>
          </td>
          <td>
            <span class="warehouse-badge">${escapeHtml(m.warehouse)}</span>
          </td>
          <td>
            <div class="stock-gauge-wrap">
              <div class="stock-numbers">
                <span class="stock-current">${m.stock} ${escapeHtml(m.unit)}</span>
                <span class="stock-threshold">Min: ${m.minStock} / Maks: ${m.maxStock}</span>
              </div>
              <div class="gauge-track">
                <div class="gauge-fill ${level}" style="width: ${pct}%"></div>
              </div>
            </div>
          </td>
          <td>
            <span class="status-pill ${level}">${getStatusLabel(level)}</span>
            <span class="runway-text">Estimasi cukup ${runway} hari (${m.dailyUsage} ${escapeHtml(m.unit)}/hr)</span>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-action="move" data-id="${escapeHtml(m.id)}" title="Catat barang masuk/keluar">± Stok</button>
              <button type="button" class="btn btn-amber btn-xs" data-action="restock" data-id="${escapeHtml(m.id)}" title="Ajukan pengiriman restock ke vendor">Restock</button>
              <button type="button" class="btn btn-primary btn-xs" data-action="chat" data-collab="${escapeHtml(m.collabId)}" data-mat="${escapeHtml(m.id)}" title="Chat langsung dengan mitra">Chat</button>
              ${level !== 'aman' ? `<button type="button" class="btn btn-danger btn-xs" data-action="alert-both" data-id="${escapeHtml(m.id)}" title="Kirim notifikasi kekurangan stok ke kedua pihak">Notif 2 Pihak</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderKolaborasi() {
    const grid = document.getElementById('kolab-grid');
    if (!grid) return;

    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    if (visibleCollabs.length === 0) {
      grid.innerHTML = `<div class="empty-state">Belum ada kolaborasi untuk identitas ini.</div>`;
      return;
    }

    grid.innerHTML = visibleCollabs.map((c) => {
      const comp = getCompany(c.companyId);
      const vend = getVendor(c.vendorId);
      const mats = state.materials.filter((m) => m.collabId === c.id);
      const shortageMats = mats.filter((m) => getStockLevel(m) !== 'aman');
      const hasShortage = shortageMats.length > 0;

      return `
        <article class="kolab-card ${hasShortage ? 'has-shortage' : ''}">
          <div class="kolab-top">
            <div>
              <div class="kolab-parties">
                <span>${escapeHtml(comp.name)}</span>
                <span class="kolab-arrow">↔</span>
                <span style="color:#2563eb">${escapeHtml(vend.name)}</span>
              </div>
              <div class="kolab-project">${escapeHtml(c.projectName)}</div>
            </div>
            <span class="status-pill ${hasShortage ? 'kritis' : 'aman'}">
              ${hasShortage ? `${shortageMats.length} Material Kurang` : 'Stok Aman'}
            </span>
          </div>

          <div class="kolab-metrics">
            <div class="kolab-metric">
              <strong>${mats.length} SKU</strong>
              <span>Material Dikelola</span>
            </div>
            <div class="kolab-metric">
              <strong>${escapeHtml(c.sla)}</strong>
              <span>SLA Pengiriman</span>
            </div>
            <div class="kolab-metric">
              <strong>${c.autoAlert ? 'Aktif (2 Pihak)' : 'Manual'}</strong>
              <span>Notif Kekurangan</span>
            </div>
          </div>

          ${hasShortage ? `
            <div class="kolab-alert-strip">
              ⚠️ Kekurangan Stok Terdeteksi: ${shortageMats.map((m) => `${escapeHtml(m.name)} (${m.stock} ${escapeHtml(m.unit)})`).join(', ')}
            </div>
          ` : ''}

          <div class="kolab-actions">
            <button type="button" class="btn btn-primary btn-sm" data-kolab-chat="${escapeHtml(c.id)}">Buka Chat Langsung</button>
            <button type="button" class="btn btn-secondary btn-sm" data-kolab-filter="${escapeHtml(c.vendorId)}">Lihat Stok Terkait</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderNotifications() {
    const feed = document.getElementById('notif-feed-list');
    if (!feed) return;

    const filterType = document.getElementById('filter-notif-type').value;
    const list = state.notifications
      .filter(isNotifVisibleToActor)
      .filter((n) => filterType === 'all' || n.type === filterType);

    if (list.length === 0) {
      feed.innerHTML = `<div class="empty-state">Tidak ada notifikasi pada kategori ini.</div>`;
      return;
    }

    feed.innerHTML = list.map((n) => {
      const compName = getCompany(n.companyId).name;
      const vendName = getVendor(n.vendorId).name;
      const cls = n.severity === 'critical' ? 'critical' : (n.type === 'restock' ? 'restock' : '');

      return `
        <div class="notif-card ${cls}">
          <div style="flex:1;min-width:260px">
            <div class="notif-card-title">${escapeHtml(n.title)}</div>
            <p class="notif-card-msg">${escapeHtml(n.message)}</p>
            <div class="notif-recipients">
              <span class="recipient-tag both">Notifikasi Terkirim ke Kedua Pihak</span>
              <span class="recipient-tag">Perusahaan: ${escapeHtml(compName)} ${n.acknowledgedByCompany ? '✓ Dikonfirmasi' : ''}</span>
              <span class="recipient-tag">Vendor: ${escapeHtml(vendName)} ${n.acknowledgedByVendor ? '✓ Dikonfirmasi' : ''}</span>
            </div>
          </div>
          <div class="notif-meta-col">
            <span class="notif-time">${formatTime(n.createdAt)} (${formatRelative(n.createdAt)})</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn btn-secondary btn-xs" data-notif-ack="${escapeHtml(n.id)}">Konfirmasi Diterima</button>
              <button type="button" class="btn btn-primary btn-xs" data-notif-chat="${escapeHtml(n.collabId)}">Chat Langsung</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderChat() {
    const threadListEl = document.getElementById('chat-thread-list');
    const messagesEl = document.getElementById('chat-messages');
    const actorBanner = document.getElementById('chat-actor-banner');
    if (!threadListEl || !messagesEl) return;

    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    if (!visibleCollabs.some((c) => c.id === activeChatCollabId) && visibleCollabs.length > 0) {
      activeChatCollabId = visibleCollabs[0].id;
    }

    actorBanner.textContent = `Anda chat sebagai: ${getActorDisplayName()}`;

    threadListEl.innerHTML = visibleCollabs.map((c) => {
      const comp = getCompany(c.companyId);
      const vend = getVendor(c.vendorId);
      const msgs = state.messages[c.id] || [];
      const lastMsg = msgs[msgs.length - 1];
      const shortCount = state.materials.filter((m) => m.collabId === c.id && getStockLevel(m) !== 'aman').length;

      return `
        <button type="button" class="chat-thread-item ${c.id === activeChatCollabId ? 'active' : ''}" data-thread-id="${escapeHtml(c.id)}">
          <div class="chat-thread-top">
            <span>${escapeHtml(comp.name.replace('PT ', ''))} ↔ ${escapeHtml(vend.name)}</span>
            ${shortCount > 0 ? `<span class="tab-pill-count alert">${shortCount}</span>` : ''}
          </div>
          <div class="chat-thread-sub">${lastMsg ? escapeHtml(lastMsg.text.slice(0, 52)) + (lastMsg.text.length > 52 ? '...' : '') : escapeHtml(c.projectName)}</div>
        </button>
      `;
    }).join('');

    const currentCollab = getCollab(activeChatCollabId);
    const headerTitle = document.getElementById('chat-header-title');
    const headerMeta = document.getElementById('chat-header-meta');
    const headerAvatar = document.getElementById('chat-header-avatar');
    const shortageStrip = document.getElementById('chat-shortage-strip');

    if (!currentCollab) {
      headerTitle.textContent = 'Tidak ada saluran kolaborasi';
      messagesEl.innerHTML = '';
      shortageStrip.classList.add('hidden');
      return;
    }

    const comp = getCompany(currentCollab.companyId);
    const vend = getVendor(currentCollab.vendorId);
    headerTitle.textContent = `${comp.name} ↔ ${vend.name}`;
    headerMeta.textContent = `● Online • ${currentCollab.projectName} • SLA ${currentCollab.sla}`;
    headerAvatar.textContent = vend.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

    const shortMats = state.materials.filter((m) => m.collabId === currentCollab.id && getStockLevel(m) !== 'aman');
    if (shortMats.length > 0) {
      shortageStrip.classList.remove('hidden');
      shortageStrip.textContent = `⚠️ Stok perlu perhatian pada kolaborasi ini: ${shortMats.map((m) => `${m.name} (${m.stock} ${m.unit})`).join(' • ')}`;
    } else {
      shortageStrip.classList.add('hidden');
    }

    const { role } = parseActor();
    const msgs = state.messages[currentCollab.id] || [];

    messagesEl.innerHTML = msgs.map((msg) => {
      let rowCls = 'theirs';
      if (msg.senderType === 'system') {
        rowCls = 'system';
      } else if (role === 'vendor') {
        rowCls = msg.senderType === 'vendor' ? 'mine' : 'theirs';
      } else {
        rowCls = msg.senderType === 'company' ? 'mine' : 'theirs';
      }

      return `
        <div class="chat-bubble-row ${rowCls}">
          ${msg.senderType !== 'system' ? `<span class="chat-sender">${escapeHtml(msg.senderName)}</span>` : ''}
          <div class="chat-bubble">${escapeHtml(msg.text)}</div>
          <span class="chat-time">${formatTime(msg.createdAt)}</span>
        </div>
      `;
    }).join('');

    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderRestockAndLogs() {
    const poList = document.getElementById('restock-po-list');
    const logList = document.getElementById('activity-log-list');
    if (!poList || !logList) return;

    const visibleCollabIds = new Set(state.collaborations.filter(isCollabVisibleToActor).map((c) => c.id));
    const orders = state.restockOrders.filter((po) => visibleCollabIds.has(po.collabId));

    if (orders.length === 0) {
      poList.innerHTML = `<div class="empty-state">Belum ada order restock.</div>`;
    } else {
      poList.innerHTML = orders.map((po) => {
        const mat = state.materials.find((m) => m.id === po.materialId);
        const collab = getCollab(po.collabId);
        const comp = collab ? getCompany(collab.companyId).name : '-';
        const vend = collab ? getVendor(collab.vendorId).name : '-';
        const statusText = po.status === 'requested' ? 'Menunggu Vendor' : (po.status === 'shipped' ? 'Dalam Pengiriman Armada' : 'Diterima di Gudang');

        return `
          <div class="po-card">
            <div class="po-top">
              <span class="po-code">${escapeHtml(po.code)} • ${escapeHtml(po.priority)}</span>
              <span class="po-status ${escapeHtml(po.status)}">${statusText}</span>
            </div>
            <div style="font-weight:700;font-size:0.9rem">${mat ? escapeHtml(mat.name) : 'Material'} (${po.qty} ${mat ? escapeHtml(mat.unit) : ''})</div>
            <div style="font-size:0.79rem;color:#475569;margin:4px 0">${escapeHtml(comp)} ↔ ${escapeHtml(vend)}</div>
            ${po.note ? `<div style="font-size:0.78rem;color:#64748b;margin-bottom:8px">Catatan: ${escapeHtml(po.note)}</div>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${po.status === 'requested' ? `<button type="button" class="btn btn-primary btn-xs" data-po-ship="${escapeHtml(po.id)}">Vendor: Kirim Armada</button>` : ''}
              ${po.status !== 'received' ? `<button type="button" class="btn btn-success btn-xs" data-po-receive="${escapeHtml(po.id)}">Perusahaan: Konfirmasi Terima &amp; Tambah Stok</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    logList.innerHTML = state.activityLogs.slice(0, 20).map((log) => `
      <div class="log-item">
        <div style="display:flex;justify-content:space-between;gap:8px">
          <strong style="font-size:0.85rem;color:${log.type === 'in' ? '#059669' : '#dc2626'}">
            ${log.type === 'in' ? `+${log.qty}` : `-${log.qty}`} ${escapeHtml(log.unit)} • ${escapeHtml(log.materialName)}
          </strong>
          <span style="font-size:0.73rem;color:#64748b">${formatRelative(log.createdAt)}</span>
        </div>
        <div style="font-size:0.78rem;color:#475569;margin-top:3px">
          ${escapeHtml(log.warehouse)} • Oleh: ${escapeHtml(log.actorName)}
        </div>
        <div style="font-size:0.76rem;color:#64748b;margin-top:2px">${escapeHtml(log.note)}</div>
      </div>
    `).join('');
  }

  function renderAll() {
    populateActorSelect();
    populateFilterDropdowns();
    renderBadgesAndBanner();
    renderStockTable();
    renderKolaborasi();
    renderNotifications();
    renderChat();
    renderRestockAndLogs();
  }

  /* ================== MODALS & ACTIONS ================== */
  function openModal(id) {
    document.getElementById(id)?.classList.remove('hidden');
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.add('hidden');
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isTarget = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tabName}`);
    });
  }

  function openMoveModal(materialId) {
    const mat = state.materials.find((m) => m.id === materialId);
    if (!mat) return;
    document.getElementById('move-material-id').value = mat.id;
    document.getElementById('modal-move-subtitle').textContent = `${mat.name} — Stok saat ini: ${mat.stock} ${mat.unit} (${mat.warehouse})`;
    document.getElementById('move-unit-label').textContent = mat.unit;
    document.getElementById('move-qty').value = '';
    document.getElementById('move-note').value = '';
    openModal('modal-stock-move');
  }

  function openRestockModal(materialId) {
    const mat = state.materials.find((m) => m.id === materialId);
    if (!mat) return;
    const suggestedQty = Math.max(20, mat.maxStock - mat.stock);
    document.getElementById('restock-material-id').value = mat.id;
    document.getElementById('restock-unit-label').textContent = mat.unit;
    document.getElementById('restock-qty').value = suggestedQty;
    document.getElementById('restock-note').value = `Pengisian ulang ${mat.name} ke ${mat.warehouse}`;
    openModal('modal-restock-po');
  }

  function openManualAlertModal(preselectedMaterialId = null) {
    const sel = document.getElementById('alert-material');
    const visibleCollabIds = new Set(state.collaborations.filter(isCollabVisibleToActor).map((c) => c.id));
    const mats = state.materials.filter((m) => visibleCollabIds.has(m.collabId));

    sel.innerHTML = mats.map((m) => {
      const c = getCollab(m.collabId);
      const comp = c ? getCompany(c.companyId).name : '';
      const vend = c ? getVendor(c.vendorId).name : '';
      return `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${m.stock} ${escapeHtml(m.unit)}) — ${escapeHtml(comp)} ↔ ${escapeHtml(vend)}</option>`;
    }).join('');

    if (preselectedMaterialId) sel.value = preselectedMaterialId;
    document.getElementById('alert-message').value = 'Peringatan kekurangan stok proyek: mohon tim perusahaan dan vendor segera berkoordinasi untuk pengiriman ulang.';
    openModal('modal-manual-alert');
  }

  function openAddMaterialModal() {
    const sel = document.getElementById('mat-kolab');
    const visibleCollabs = state.collaborations.filter(isCollabVisibleToActor);
    sel.innerHTML = visibleCollabs.map((c) => {
      const comp = getCompany(c.companyId).name;
      const vend = getVendor(c.vendorId).name;
      return `<option value="${escapeHtml(c.id)}">${escapeHtml(comp)} ↔ ${escapeHtml(vend)} (${escapeHtml(c.projectName)})</option>`;
    }).join('');
    openModal('modal-add-material');
  }

  function openAddKolabModal() {
    document.getElementById('kolab-company').innerHTML = state.companies
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
    document.getElementById('kolab-vendor').innerHTML = state.vendors
      .map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} (${escapeHtml(v.specialty)})</option>`).join('');
    openModal('modal-add-kolab');
  }

  function exportCsv() {
    const visibleCollabIds = new Set(state.collaborations.filter(isCollabVisibleToActor).map((c) => c.id));
    const rows = state.materials.filter((m) => visibleCollabIds.has(m.collabId));
    const header = ['SKU', 'Material', 'Kategori', 'Perusahaan', 'Vendor', 'Gudang', 'Stok', 'Batas Minimum', 'Satuan', 'Status'];
    const lines = [header.join(',')];

    rows.forEach((m) => {
      const c = getCollab(m.collabId);
      const comp = c ? getCompany(c.companyId).name : '';
      const vend = c ? getVendor(c.vendorId).name : '';
      const cols = [m.sku, m.name, m.category, comp, vend, m.warehouse, m.stock, m.minStock, m.unit, getStatusLabel(getStockLevel(m))];
      lines.push(cols.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consynstruct-stok-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ================== EVENT BINDINGS ================== */
  function bindEvents() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Actor switcher
    document.getElementById('active-actor-select').addEventListener('change', (e) => {
      activeActor = e.target.value;
      renderAll();
      showToast('Identitas Diubah', `Anda sekarang melihat portal sebagai ${getActorDisplayName()}.`, 'info');
    });

    // Sync now & auto refresh
    document.getElementById('btn-sync-now').addEventListener('click', () => syncFromRemote(true));
    document.getElementById('auto-refresh-select').addEventListener('change', configureAutoRefresh);

    // Filters
    ['filter-search', 'filter-gudang', 'filter-vendor', 'filter-kategori', 'filter-status'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderStockTable);
    });

    document.getElementById('filter-notif-type').addEventListener('change', renderNotifications);

    // Notification popover
    const popover = document.getElementById('notif-popover');
    document.getElementById('btn-toggle-notif-popover').addEventListener('click', (e) => {
      e.stopPropagation();
      popover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!popover.contains(e.target) && e.target.id !== 'btn-toggle-notif-popover') {
        popover.classList.add('hidden');
      }
    });

    document.getElementById('btn-mark-all-read').addEventListener('click', async () => {
      state.notifications.forEach((n) => {
        if (!n.readBy.includes(activeActor)) n.readBy.push(activeActor);
      });
      await persistState();
      renderAll();
    });

    document.getElementById('btn-goto-notif-tab').addEventListener('click', () => {
      popover.classList.add('hidden');
      switchTab('notifikasi');
    });

    // Banner buttons
    document.getElementById('btn-filter-shortage').addEventListener('click', () => {
      switchTab('stok');
      document.getElementById('filter-status').value = 'attention';
      renderStockTable();
    });

    document.getElementById('btn-banner-open-chat').addEventListener('click', () => {
      const visibleCollabIds = new Set(state.collaborations.filter(isCollabVisibleToActor).map((c) => c.id));
      const shortMat = state.materials.find((m) => visibleCollabIds.has(m.collabId) && getStockLevel(m) !== 'aman');
      if (shortMat) activeChatCollabId = shortMat.collabId;
      switchTab('chat');
      renderChat();
    });

    // Floating chat button
    document.getElementById('btn-floating-chat').addEventListener('click', () => {
      switchTab('chat');
      renderChat();
    });

    // Modal triggers
    document.getElementById('btn-open-manual-alert').addEventListener('click', () => openManualAlertModal());
    document.getElementById('btn-notif-tab-manual').addEventListener('click', () => openManualAlertModal());
    document.getElementById('btn-open-add-material').addEventListener('click', openAddMaterialModal);
    document.getElementById('btn-open-add-kolab').addEventListener('click', openAddKolabModal);
    document.getElementById('btn-export-csv').addEventListener('click', exportCsv);

    // Simulate project usage to demo live shortage detection
    document.getElementById('btn-simulate-usage').addEventListener('click', async () => {
      const visibleCollabIds = new Set(state.collaborations.filter(isCollabVisibleToActor).map((c) => c.id));
      const candidates = state.materials.filter((m) => visibleCollabIds.has(m.collabId) && m.stock > 0);
      if (candidates.length === 0) {
        showToast('Tidak Ada Material', 'Semua stok pada filter aktif sudah 0.', 'info');
        return;
      }
      // Prefer an item near threshold or healthy so user sees transition
      const target = candidates.find((m) => getStockLevel(m) === 'aman') || candidates[0];
      const usedQty = Math.min(target.stock, Math.max(10, Math.ceil(target.stock - target.minStock + 8)));
      await applyStockMovement(target.id, 'out', usedQty, 'Simulasi pemakaian lapangan real-time');
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Stock table row actions
    document.getElementById('stock-table-body').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === 'move') openMoveModal(id);
      if (action === 'restock') openRestockModal(id);
      if (action === 'alert-both') openManualAlertModal(id);
      if (action === 'chat') {
        activeChatCollabId = btn.dataset.collab;
        const mat = state.materials.find((m) => m.id === btn.dataset.mat);
        switchTab('chat');
        renderChat();
        if (mat && getStockLevel(mat) !== 'aman') {
          document.getElementById('chat-message-input').value =
            `Halo tim mitra, untuk ${mat.name} (${mat.sku}) di ${mat.warehouse} stok tersisa ${mat.stock} ${mat.unit}. Mohon info kesiapan pengiriman.`;
          document.getElementById('chat-message-input').focus();
        }
      }
    });

    // Collaboration grid actions
    document.getElementById('kolab-grid').addEventListener('click', (e) => {
      const chatBtn = e.target.closest('[data-kolab-chat]');
      if (chatBtn) {
        activeChatCollabId = chatBtn.dataset.kolabChat;
        switchTab('chat');
        renderChat();
        return;
      }
      const filterBtn = e.target.closest('[data-kolab-filter]');
      if (filterBtn) {
        switchTab('stok');
        document.getElementById('filter-vendor').value = filterBtn.dataset.kolabFilter;
        renderStockTable();
      }
    });

    // Notification feed actions
    document.getElementById('notif-feed-list').addEventListener('click', async (e) => {
      const ackBtn = e.target.closest('[data-notif-ack]');
      if (ackBtn) {
        const notif = state.notifications.find((n) => n.id === ackBtn.dataset.notifAck);
        if (notif) {
          const { role } = parseActor();
          if (role === 'vendor') notif.acknowledgedByVendor = true;
          else if (role === 'company') notif.acknowledgedByCompany = true;
          else {
            notif.acknowledgedByCompany = true;
            notif.acknowledgedByVendor = true;
          }
          if (!notif.readBy.includes(activeActor)) notif.readBy.push(activeActor);
          await persistState();
          renderAll();
          showToast('Dikonfirmasi', 'Status penerimaan notifikasi telah diperbarui untuk kedua pihak.', 'success');
        }
        return;
      }

      const chatBtn = e.target.closest('[data-notif-chat]');
      if (chatBtn) {
        activeChatCollabId = chatBtn.dataset.notifChat;
        switchTab('chat');
        renderChat();
      }
    });

    // Chat thread selection & messaging
    document.getElementById('chat-thread-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-thread-id]');
      if (!btn) return;
      activeChatCollabId = btn.dataset.threadId;
      renderChat();
    });

    document.getElementById('chat-composer-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-message-input');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      await sendChatMessage(activeChatCollabId, val);
    });

    document.getElementById('chat-quick-replies').addEventListener('click', async (e) => {
      const chip = e.target.closest('.quick-reply-chip');
      if (!chip) return;
      await sendChatMessage(activeChatCollabId, chip.dataset.msg);
    });

    document.getElementById('btn-chat-share-shortage').addEventListener('click', async () => {
      const shortMats = state.materials.filter((m) => m.collabId === activeChatCollabId && getStockLevel(m) !== 'aman');
      if (shortMats.length === 0) {
        await sendChatMessage(activeChatCollabId, 'Info gudang terkini: seluruh material pada kolaborasi ini dalam kondisi stok aman.');
      } else {
        const summary = shortMats.map((m) => `• ${m.name} (${m.warehouse}): sisa ${m.stock} ${m.unit} [Min ${m.minStock}]`).join(' | ');
        await sendChatMessage(activeChatCollabId, `📋 Laporan Stok Menipis Terkini: ${summary}`);
      }
    });

    // PO actions
    document.getElementById('restock-po-list').addEventListener('click', async (e) => {
      const shipBtn = e.target.closest('[data-po-ship]');
      if (shipBtn) {
        const po = state.restockOrders.find((p) => p.id === shipBtn.dataset.poShip);
        if (po) {
          po.status = 'shipped';
          const mat = state.materials.find((m) => m.id === po.materialId);
          const collab = getCollab(po.collabId);
          if (collab) {
            state.notifications.unshift({
              id: `notif-${Date.now()}`,
              type: 'restock',
              severity: 'info',
              title: `ARMADA BERANGKAT: ${po.code}`,
              message: `${getVendor(collab.vendorId).name} telah mengirim ${po.qty} ${mat?.unit || ''} ${mat?.name || ''} menuju ${mat?.warehouse || 'site proyek'}.`,
              collabId: collab.id,
              companyId: collab.companyId,
              vendorId: collab.vendorId,
              materialId: po.materialId,
              recipients: [getCompany(collab.companyId).name, getVendor(collab.vendorId).name],
              acknowledgedByCompany: false,
              acknowledgedByVendor: true,
              readBy: [],
              createdAt: nowIso()
            });
          }
          await persistState();
          renderAll();
          showToast('Armada Dikirim', `Status ${po.code} diperbarui menjadi Dalam Pengiriman.`, 'success');
        }
        return;
      }

      const recBtn = e.target.closest('[data-po-receive]');
      if (recBtn) {
        const po = state.restockOrders.find((p) => p.id === recBtn.dataset.poReceive);
        if (po && po.status !== 'received') {
          po.status = 'received';
          await applyStockMovement(po.materialId, 'in', po.qty, `Penerimaan Restock ${po.code}`);
        }
      }
    });

    // Forms
    document.getElementById('form-stock-move').addEventListener('submit', async (e) => {
      e.preventDefault();
      const matId = document.getElementById('move-material-id').value;
      const type = document.getElementById('move-type').value;
      const qty = Number(document.getElementById('move-qty').value);
      const note = document.getElementById('move-note').value.trim();
      closeModal('modal-stock-move');
      await applyStockMovement(matId, type, qty, note);
    });

    document.getElementById('form-add-material').addEventListener('submit', async (e) => {
      e.preventDefault();
      const mat = {
        id: `mat-${Date.now()}`,
        sku: document.getElementById('mat-sku').value.trim().toUpperCase(),
        name: document.getElementById('mat-nama').value.trim(),
        category: document.getElementById('mat-kategori').value,
        collabId: document.getElementById('mat-kolab').value,
        warehouse: document.getElementById('mat-gudang').value.trim(),
        stock: Number(document.getElementById('mat-stok').value),
        minStock: Number(document.getElementById('mat-min').value),
        maxStock: Number(document.getElementById('mat-max').value),
        unit: document.getElementById('mat-satuan').value.trim(),
        dailyUsage: Number(document.getElementById('mat-usage').value),
        updatedAt: nowIso()
      };
      state.materials.unshift(mat);
      closeModal('modal-add-material');
      if (getStockLevel(mat) !== 'aman') {
        triggerDualPartyShortage(mat, 'Material baru didaftarkan dengan stok di bawah batas minimum');
      }
      await persistState();
      renderAll();
      e.target.reset();
      showToast('Material Ditambahkan', `${mat.name} kini terpantau secara real-time.`, 'success');
    });

    document.getElementById('form-add-kolab').addEventListener('submit', async (e) => {
      e.preventDefault();
      const newCollab = {
        id: `kolab-${Date.now()}`,
        companyId: document.getElementById('kolab-company').value,
        vendorId: document.getElementById('kolab-vendor').value,
        projectName: document.getElementById('kolab-proyek').value.trim(),
        sla: document.getElementById('kolab-sla').value.trim(),
        autoAlert: document.getElementById('kolab-auto-alert').value === 'true',
        status: 'Aktif'
      };
      state.collaborations.unshift(newCollab);
      state.messages[newCollab.id] = [
        {
          id: `msg-${Date.now()}`,
          senderType: 'system',
          senderName: 'Sistem Consynstruct',
          text: `Kolaborasi baru diaktifkan antara ${getCompany(newCollab.companyId).name} dan ${getVendor(newCollab.vendorId).name} untuk ${newCollab.projectName}.`,
          createdAt: nowIso()
        }
      ];
      closeModal('modal-add-kolab');
      await persistState();
      renderAll();
      e.target.reset();
      showToast('Kolaborasi Aktif', 'Perusahaan & Vendor kini terhubung dalam satu saluran.', 'success');
    });

    document.getElementById('form-manual-alert').addEventListener('submit', async (e) => {
      e.preventDefault();
      const matId = document.getElementById('alert-material').value;
      const severity = document.getElementById('alert-severity').value;
      const msg = document.getElementById('alert-message').value.trim();
      closeModal('modal-manual-alert');
      await sendManualDualNotification(matId, severity, msg);
    });

    document.getElementById('form-restock-po').addEventListener('submit', async (e) => {
      e.preventDefault();
      const matId = document.getElementById('restock-material-id').value;
      const mat = state.materials.find((m) => m.id === matId);
      if (!mat) return;
      const collab = getCollab(mat.collabId);
      const qty = Number(document.getElementById('restock-qty').value);
      const priority = document.getElementById('restock-priority').value;
      const note = document.getElementById('restock-note').value.trim();

      const po = {
        id: `po-${Date.now()}`,
        code: `PO-KNS-${String(Math.floor(1000 + Math.random() * 9000))}`,
        materialId: mat.id,
        collabId: mat.collabId,
        qty,
        priority,
        note,
        status: 'requested',
        createdAt: nowIso()
      };
      state.restockOrders.unshift(po);

      if (collab) {
        const compName = getCompany(collab.companyId).name;
        const vendName = getVendor(collab.vendorId).name;
        state.notifications.unshift({
          id: `notif-${Date.now()}`,
          type: 'restock',
          severity: 'info',
          title: `ORDER RESTOCK BARU: ${po.code}`,
          message: `${compName} mengajukan restock ${qty} ${mat.unit} ${mat.name} (${priority}) kepada ${vendName}.`,
          collabId: collab.id,
          companyId: collab.companyId,
          vendorId: collab.vendorId,
          materialId: mat.id,
          recipients: [compName, vendName],
          acknowledgedByCompany: true,
          acknowledgedByVendor: false,
          readBy: [],
          createdAt: nowIso()
        });

        if (!state.messages[collab.id]) state.messages[collab.id] = [];
        state.messages[collab.id].push({
          id: `msg-${Date.now()}`,
          senderType: 'system',
          senderName: 'Order Restock PO',
          text: `📦 ${po.code} dikirim ke ${vendName}: ${qty} ${mat.unit} ${mat.name} (${priority}) untuk ${mat.warehouse}.`,
          createdAt: nowIso()
        });
      }

      closeModal('modal-restock-po');
      await persistState();
      renderAll();
      showToast('Order Restock Terkirim', `${po.code} telah dikirim ke Vendor & dicatat untuk kedua pihak.`, 'success');
    });

    // Reset demo data
    document.getElementById('btn-reset-demo').addEventListener('click', async () => {
      state = createInitialState();
      if (serverAvailable) {
        try {
          await fetch(`${API_URL}?action=reset`, { method: 'POST' });
        } catch (_) {
          // ignore
        }
      }
      await persistState();
      renderAll();
      showToast('Data Direset', 'Data kolaborasi, stok konstruksi, notifikasi, dan chat dikembalikan ke awal.', 'info');
    });

    // Cross-tab BroadcastChannel listener
    if (broadcast) {
      broadcast.onmessage = (event) => {
        if (event.data && event.data.type === 'state_updated' && event.data.state) {
          state = event.data.state;
          saveLocalOnly();
          lastSyncDate = new Date();
          updateLiveIndicator();
          renderAll();
        }
      };
    }
  }

  /* ================== BOOTSTRAP ================== */
  async function init() {
    await loadInitialState();
    bindEvents();
    renderAll();
    updateLiveIndicator();
    configureAutoRefresh();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
