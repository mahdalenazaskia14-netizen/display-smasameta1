// Inisialisasi variabel dan state
let queueList = [];
let currentQueue = null;
let operatorData = {};
const operators = [
    { id: 'operator1', name: 'Operator 1 - Pendaftaran', queue: [] },
    { id: 'operator2', name: 'Operator 2 - Administrasi', queue: [] },
    { id: 'operator3', name: 'Operator 3 - Tes Akademik', queue: [] },
    { id: 'operator4', name: 'Operator 4 - Tes Wawancara', queue: [] },
    { id: 'operator5', name: 'Operator 5 - Konsultasi', queue: [] },
    { id: 'operator6', name: 'Operator 6 - Pengumuman', queue: [] },
    { id: 'operator7', name: 'Operator 7 - Kelengkapan Berkas', queue: [] },
    { id: 'operator8', name: 'Operator 8 - Lainnya', queue: [] }
];

// Inisialisasi SpeechSynthesis untuk suara panggilan
const speech = window.speechSynthesis;
let voices = [];
let selectedVoice = null;

// DOM Elements
const currentQueueElement = document.getElementById('queue-number');
const operatorNameElement = document.getElementById('operator-name');
const callButton = document.getElementById('call-btn');
const addQueueButton = document.getElementById('add-queue-btn');
const updateQueueButton = document.getElementById('update-queue-btn');
const resetQueueButton = document.getElementById('reset-queue-btn');
const skipQueueButton = document.getElementById('skip-queue-btn');
const volumeSlider = document.getElementById('volume-slider');
const volumeValue = document.getElementById('volume-value');
const operatorSelect = document.getElementById('operator-select');
const editQueueNumber = document.getElementById('edit-queue-number');
const editOperator = document.getElementById('edit-operator');
const nextQueuesList = document.getElementById('next-queues-list');
const operatorStatus = document.getElementById('operator-status');
const callSound = document.getElementById('call-sound');
const currentDateElement = document.getElementById('current-date');
const currentTimeElement = document.getElementById('current-time');

// Inisialisasi aplikasi
function initApp() {
    // Load data dari localStorage jika ada
    loadFromLocalStorage();
    
    // Setup Speech Synthesis
    setupSpeechSynthesis();
    
    // Setup event listeners
    setupEventListeners();
    
    // Update tampilan awal
    updateDisplay();
    updateOperatorStatus();
    updateNextQueuesList();
    updateDateTime();
    
    // Update waktu setiap detik
    setInterval(updateDateTime, 1000);
    
    // Tambahkan beberapa antrian contoh jika kosong
    if (queueList.length === 0) {
        addExampleQueues();
    }
}

// Setup Speech Synthesis
function setupSpeechSynthesis() {
    // Tunggu sampai voices tersedia
    speech.onvoiceschanged = function() {
        voices = speech.getVoices();
        
        // Cari voice wanita dalam bahasa Indonesia
        selectedVoice = voices.find(voice => 
            voice.lang.startsWith('id') || 
            voice.lang.startsWith('en') && voice.name.toLowerCase().includes('female')
        );
        
        // Jika tidak ditemukan, gunakan voice pertama
        if (!selectedVoice && voices.length > 0) {
            selectedVoice = voices[0];
        }
    };
}

// Setup event listeners
function setupEventListeners() {
    // Tombol panggil antrian
    callButton.addEventListener('click', callNextQueue);
    
    // Tombol tambah antrian
    addQueueButton.addEventListener('click', addNewQueue);
    
    // Tombol update antrian
    updateQueueButton.addEventListener('click', updateCurrentQueue);
    
    // Tombol reset antrian
    resetQueueButton.addEventListener('click', resetQueue);
    
    // Tombol skip antrian
    skipQueueButton.addEventListener('click', skipCurrentQueue);
    
    // Slider volume
    volumeSlider.addEventListener('input', updateVolume);
    
    // Tekan Enter pada input nomor antrian
    editQueueNumber.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            updateCurrentQueue();
        }
    });
}

// Update tanggal dan waktu
function updateDateTime() {
    const now = new Date();
    
    // Format tanggal: Senin, 17 Juli 2023
    const optionsDate = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = now.toLocaleDateString('id-ID', optionsDate);
    currentDateElement.textContent = formattedDate;
    
    // Format waktu: 14:30:45
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    currentTimeElement.textContent = `${hours}:${minutes}:${seconds}`;
}

// Tambah antrian baru
function addNewQueue() {
    const operatorId = operatorSelect.value;
    const operator = operators.find(op => op.id === operatorId);
    
    if (!operator) return;
    
    // Generate nomor antrian
    const queueNumber = generateQueueNumber(operatorId);
    
    // Tambahkan ke antrian operator
    operator.queue.push(queueNumber);
    
    // Tambahkan ke daftar antrian global
    const queueItem = {
        number: queueNumber,
        operator: operatorId,
        operatorName: operator.name,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    
    queueList.push(queueItem);
    
    // Simpan ke localStorage
    saveToLocalStorage();
    
    // Update tampilan
    updateNextQueuesList();
    updateOperatorStatus();
    
    // Tampilkan notifikasi
    showNotification(`Antrian ${queueNumber} telah ditambahkan ke ${operator.name}`);
}

// Generate nomor antrian
function generateQueueNumber(operatorId) {
    const operatorIndex = operators.findIndex(op => op.id === operatorId) + 1;
    const queueCount = queueList.filter(q => q.operator === operatorId).length + 1;
    return `A${operatorIndex}${String(queueCount).padStart(3, '0')}`;
}

// Panggil antrian berikutnya
function callNextQueue() {
    // Cari operator yang memiliki antrian
    const operatorWithQueue = operators.find(op => op.queue.length > 0);
    
    if (!operatorWithQueue) {
        showNotification('Tidak ada antrian yang menunggu');
        return;
    }
    
    // Ambil antrian pertama dari operator tersebut
    const queueNumber = operatorWithQueue.queue.shift();
    
    // Temukan informasi lengkap antrian
    const queueIndex = queueList.findIndex(q => q.number === queueNumber && q.operator === operatorWithQueue.id);
    
    if (queueIndex !== -1) {
        currentQueue = queueList[queueIndex];
        queueList.splice(queueIndex, 1);
        
        // Update tampilan
        updateDisplay();
        updateNextQueuesList();
        updateOperatorStatus();
        
        // Simpan ke localStorage
        saveToLocalStorage();
        
        // Putar suara panggilan
        playCallSound();
        
        // Ucapkan nomor antrian
        speakQueueNumber();
        
        // Tampilkan notifikasi
        showNotification(`Memanggil antrian ${currentQueue.number} ke ${currentQueue.operatorName}`);
    }
}

// Putar suara panggilan
function playCallSound() {
    callSound.volume = volumeSlider.value / 100;
    callSound.currentTime = 0;
    callSound.play().catch(e => console.log("Audio error:", e));
}

// Ucapkan nomor antrian
function speakQueueNumber() {
    if (!speech.speaking && currentQueue) {
        const utterance = new SpeechSynthesisUtterance();
        utterance.text = `Nomor antrian ${currentQueue.number.split('').join(' ')} silakan menuju ${currentQueue.operatorName}`;
        utterance.rate = 0.9;
        utterance.pitch = 1.2;
        utterance.volume = volumeSlider.value / 100;
        
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }
        
        speech.speak(utterance);
    }
}

// Update antrian saat ini
function updateCurrentQueue() {
    const queueNumber = editQueueNumber.value.trim();
    const operatorId = editOperator.value;
    const operator = operators.find(op => op.id === operatorId);
    
    if (!queueNumber) {
        showNotification('Masukkan nomor antrian terlebih dahulu');
        return;
    }
    
    if (!operator) {
        showNotification('Pilih operator terlebih dahulu');
        return;
    }
    
    // Update antrian saat ini
    currentQueue = {
        number: queueNumber.toUpperCase(),
        operator: operatorId,
        operatorName: operator.name,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    
    // Update tampilan
    updateDisplay();
    
    // Simpan ke localStorage
    saveToLocalStorage