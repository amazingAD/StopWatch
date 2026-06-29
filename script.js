document.addEventListener('DOMContentLoaded', () => {
    let startTime = 0;
    let elapsedTime = 0;
    let timerInterval;
    let isRunning = false;
    let laps = [];

    // Synthesized Sound FX Node Engine
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    function playTone(freq, duration, type = 'sine', volume = 0.1) {
        try {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = type;
            osc.frequency.value = freq;
            gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) { console.log("Audio waiting for interaction handshakes"); }
    }

    // Capture Selectors
    const startPauseBtn = document.getElementById('startPauseBtn');
    const playIcon = document.getElementById('playIcon');
    const lapBtn = document.getElementById('lapBtn');
    const resetBtn = document.getElementById('resetBtn');
    const digitalTime = document.getElementById('digitalTime');
    const lapCounter = document.getElementById('lapCounter');
    const noSplitsMessage = document.getElementById('noSplitsMessage');
    const splitsTable = document.getElementById('splitsTable');
    const splitsBody = document.getElementById('splitsBody');
    const mainHandWrap = document.getElementById('mainHandWrap');
    const subHand = document.getElementById('subHand');
    const hourHandWrap = document.getElementById('hourHandWrap');
    const minuteHandWrap = document.getElementById('minuteHandWrap');
    const ticksContainer = document.getElementById('ticksContainer');

    // Build Chronograph Dial Ticks Dynamically
    function generateClockTicks() {
        if (!ticksContainer) return;
        for (let i = 0; i < 60; i++) {
            const tick = document.createElement('div');
            tick.classList.add('tick');
            if (i % 5 === 0) tick.classList.add('major');
            tick.style.transform = `translateX(-50%) rotate(${i * 6}deg)`;
            ticksContainer.appendChild(tick);
        }
    }
    generateClockTicks();

    // Set Analog Wall Time Default Layout Positions
    function updateClockTimeWall() {
        const now = new Date();
        const hr = now.getHours();
        const min = now.getMinutes();
        
        const hrDeg = (hr % 12) * 30 + min * 0.5;
        const minDeg = min * 6;

        if (!isRunning) {
            if (hourHandWrap) hourHandWrap.style.transform = `rotate(${hrDeg}deg)`;
            if (minuteHandWrap) minuteHandWrap.style.transform = `rotate(${minDeg}deg)`;
        }
    }
    setInterval(updateClockTimeWall, 60000);
    updateClockTimeWall();

    function formatChronometerTime(ms) {
        let minutes = Math.floor(ms / 60000);
        let seconds = Math.floor((ms % 60000) / 1000);
        let centiseconds = Math.floor((ms % 1000) / 10);
        return `${minutes < 10 ? '0' + minutes : minutes}:${seconds < 10 ? '0' + seconds : seconds}.${centiseconds < 10 ? '0' + centiseconds : centiseconds}`;
    }

    let lastTickSecond = -1;
    function updateStopwatch() {
        elapsedTime = Date.now() - startTime;
        digitalTime.textContent = formatChronometerTime(elapsedTime);
        
        const seconds = elapsedTime / 1000;
        const minutes = seconds / 60;
        
        // Mechanical escapement tracking audio tick sound
        let currentSecondAbsolute = Math.floor(seconds);
        if (currentSecondAbsolute !== lastTickSecond) {
            playTone(900, 0.02, 'triangle', 0.02);
            lastTickSecond = currentSecondAbsolute;
        }

        if (mainHandWrap) mainHandWrap.style.transform = `rotate(${(seconds % 60) * 6}deg)`;
        if (subHand) subHand.style.transform = `rotate(${(minutes % 30) * 12}deg)`;
    }

    function calculateAnalyticsAndRender() {
        splitsBody.innerHTML = '';
        if (laps.length === 0) {
            splitsTable.classList.add('hidden');
            noSplitsMessage.classList.remove('hidden');
            return;
        }

        splitsTable.classList.remove('hidden');
        noSplitsMessage.classList.add('hidden');

        let dynamicLapDurations = [];
        for (let i = 0; i < laps.length; i++) {
            let previousMilestone = (i === 0) ? 0 : laps[i - 1];
            let actualLapDuration = laps[i] - previousMilestone;
            dynamicLapDurations.push(actualLapDuration);
        }

        let minVal = Math.min(...dynamicLapDurations);
        let maxVal = Math.max(...dynamicLapDurations);

        for (let i = dynamicLapDurations.length - 1; i >= 0; i--) {
            const row = document.createElement('tr');
            if (dynamicLapDurations.length > 1) {
                if (dynamicLapDurations[i] === minVal) row.classList.add('fastest');
                else if (dynamicLapDurations[i] === maxVal) row.classList.add('slowest');
            }
            row.innerHTML = `
                <td>Lap ${i + 1}</td>
                <td>${formatChronometerTime(laps[i])}</td>
                <td>+${formatChronometerTime(dynamicLapDurations[i]).substring(3)}</td>
            `;
            splitsBody.appendChild(row);
        }
    }

    function commitToLocalStorage() {
        localStorage.setItem('luxury_chrono_laps', JSON.stringify(laps));
        localStorage.setItem('luxury_chrono_elapsed', elapsedTime);
    }

    // Toggle Execution Engines
    startPauseBtn.addEventListener('click', () => {
        playTone(1100, 0.06, 'sine', 0.1);
        if (!isRunning) {
            startTime = Date.now() - elapsedTime;
            timerInterval = setInterval(updateStopwatch, 10);
            isRunning = true;
            playIcon.className = 'pause-bars';
            lapBtn.disabled = false;
        } else {
            clearInterval(timerInterval);
            isRunning = false;
            playIcon.className = 'play-triangle';
            commitToLocalStorage();
        }
    });

    lapBtn.addEventListener('click', () => {
        if (!isRunning) return;
        playTone(1300, 0.04, 'sine', 0.08);
        laps.push(elapsedTime);
        lapCounter.textContent = `${laps.length} LAPS`;
        calculateAnalyticsAndRender();
        commitToLocalStorage();
    });

    resetBtn.addEventListener('click', () => {
        playTone(550, 0.1, 'sine', 0.08);
        clearInterval(timerInterval);
        isRunning = false;
        startTime = 0;
        elapsedTime = 0;
        laps = [];
        
        localStorage.removeItem('luxury_chrono_laps');
        localStorage.removeItem('luxury_chrono_elapsed');

        digitalTime.textContent = "00:00.00";
        if (mainHandWrap) mainHandWrap.style.transform = 'rotate(0deg)';
        if (subHand) subHand.style.transform = 'rotate(0deg)';
        lapCounter.textContent = "0 LAPS";
        playIcon.className = 'play-triangle';
        
        lapBtn.disabled = true;
        calculateAnalyticsAndRender();
        updateClockTimeWall();
    });

    // Theme Finish Selectors
    const dots = document.querySelectorAll('.jewel-dot');
    dots.forEach(dot => {
        dot.addEventListener('click', (e) => {
            playTone(1400, 0.03, 'sine', 0.04);
            dots.forEach(d => d.classList.remove('active'));
            e.target.classList.add('active');
            
            const selectedHexColor = e.target.getAttribute('data-color');
            document.documentElement.style.setProperty('--accent-glow', selectedHexColor);
            localStorage.setItem('luxury_chrono_accent', selectedHexColor);
        });
    });

    // Hotkey Controls
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            startPauseBtn.click();
        } else if (e.key.toLowerCase() === 'l' && !lapBtn.disabled) {
            lapBtn.click();
        } else if (e.key.toLowerCase() === 'r') {
            resetBtn.click();
        }
    });

    // Sync state storage hydration 
    (function hydrateStorage() {
        const savedAccent = localStorage.getItem('luxury_chrono_accent');
        if (savedAccent) {
            document.documentElement.style.setProperty('--accent-glow', savedAccent);
            dots.forEach(d => {
                if(d.getAttribute('data-color') === savedAccent) {
                    dots.forEach(dot => dot.classList.remove('active'));
                    d.classList.add('active');
                }
            });
        }
        const savedLaps = localStorage.getItem('luxury_chrono_laps');
        const savedElapsed = localStorage.getItem('luxury_chrono_elapsed');
        if (savedLaps) {
            laps = JSON.parse(savedLaps);
            lapCounter.textContent = `${laps.length} LAPS`;
            calculateAnalyticsAndRender();
        }
        if (savedElapsed) {
            elapsedTime = parseInt(savedElapsed, 10);
            digitalTime.textContent = formatChronometerTime(elapsedTime);
            if (mainHandWrap) mainHandWrap.style.transform = `rotate(${((elapsedTime / 1000) % 60) * 6}deg)`;
            if (subHand) subHand.style.transform = `rotate(${(((elapsedTime / 1000) / 60) % 30) * 12}deg)`;
        }
    })();
});