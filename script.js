document.addEventListener('DOMContentLoaded', () => {
    const notifyBtn = document.getElementById('notifyBtn');
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    const toastContainer = document.getElementById('toastContainer');

    let audioCtx = null;
    let count = 0;

    // Check Notification support and initial permission status
    updatePermissionStatus();

    function updatePermissionStatus() {
        if (!('Notification' in window)) {
            statusBadge.className = 'status-badge denied';
            statusText.textContent = 'Notificações não suportadas';
            return;
        }

        switch (Notification.permission) {
            case 'granted':
                statusBadge.className = 'status-badge granted';
                statusText.textContent = 'Notificações ativadas';
                break;
            case 'denied':
                statusBadge.className = 'status-badge denied';
                statusText.textContent = 'Notificações bloqueadas';
                break;
            default:
                statusBadge.className = 'status-badge';
                statusText.textContent = 'Permissão pendente';
                break;
        }
    }

    // Web Audio API Synth Sound Generator for crisp audio chime
    function playNotificationSound() {
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const now = audioCtx.currentTime;

            // Oscillator 1 (First Note - E5 659.25Hz)
            const osc1 = audioCtx.createOscillator();
            const gain1 = audioCtx.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(659.25, now);
            gain1.gain.setValueAtTime(0.15, now);
            gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc1.connect(gain1);
            gain1.connect(audioCtx.destination);

            // Oscillator 2 (Second Note - A5 880Hz, delayed by 0.1s)
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(880, now + 0.1);
            gain2.gain.setValueAtTime(0.2, now + 0.1);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);

            osc1.start(now);
            osc1.stop(now + 0.4);
            osc2.start(now + 0.1);
            osc2.stop(now + 0.6);
        } catch (e) {
            console.log('Áudio desativado ou não suportado no navegador:', e);
        }
    }

    // Create custom SVG notification icon data URL
    function createIconUrl() {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="%2306b6d4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>`;
        return 'data:image/svg+xml;utf8,' + svg;
    }

    // Show In-App Toast Notification
    function showToast(title, message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        
        toast.innerHTML = `
            <div class="toast-icon-wrapper">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                </svg>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" aria-label="Fechar">&times;</button>
            <div class="toast-progress"></div>
        `;

        const closeBtn = toast.querySelector('.toast-close');
        const removeToast = () => {
            if (toast.classList.contains('hiding')) return;
            toast.classList.add('hiding');
            toast.addEventListener('animationend', () => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            });
        };

        closeBtn.addEventListener('click', removeToast);
        setTimeout(removeToast, 4000);

        toastContainer.appendChild(toast);
    }

    // Trigger System Native Notification
    function triggerSystemNotification(title, body) {
        if (!('Notification' in window)) return;

        if (Notification.permission === 'granted') {
            try {
                new Notification(title, {
                    body: body,
                    icon: createIconUrl(),
                    badge: createIconUrl(),
                    tag: 'button-notification-' + Date.now(),
                    renotify: true
                });
            } catch (e) {
                console.log('Falha ao instanciar notificação nativa:', e);
            }
        }
    }

    // Button Click Handler
    notifyBtn.addEventListener('click', async () => {
        count++;
        playNotificationSound();

        const title = `🔔 Notificação #${count}`;
        const message = `Você clicou no botão às ${new Date().toLocaleTimeString('pt-BR')}!`;

        // Always show the visually appealing In-App Toast
        showToast(title, message);

        // Request browser permission if default, then emit system notification
        if ('Notification' in window) {
            if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                updatePermissionStatus();
                if (permission === 'granted') {
                    triggerSystemNotification(title, message);
                }
            } else if (Notification.permission === 'granted') {
                triggerSystemNotification(title, message);
            }
        }
    });
});
