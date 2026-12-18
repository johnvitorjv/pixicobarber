import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Download, Share } from 'lucide-react';

const DISMISSED_KEY = 'pwa-install-dismissed';
const INSTALLED_KEY = 'pwa-install-installed';

function remember(key, value = Date.now().toString()) {
    try { localStorage.setItem(key, value); } catch { /* Optional preference. */ }
}

export default function InstallPrompt() {
    const location = useLocation();
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showBanner, setShowBanner] = useState(false);
    const [isIOS] = useState(() => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const [isStandalone, setIsStandalone] = useState(() => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
    const [atTop, setAtTop] = useState(true);
    const [instructions, setInstructions] = useState(false);
    useEffect(() => {
        const position = () => setAtTop(window.scrollY < 40);
        position();
        window.addEventListener('scroll', position, { passive: true });
        return () => window.removeEventListener('scroll', position);
    }, []);
    const [updateWorker, setUpdateWorker] = useState(null);

    useEffect(() => {
        // Já está instalado como PWA?
        const standalone = window.matchMedia('(display-mode: standalone)').matches
            || window.navigator.standalone === true;
        if (standalone) return;

        // Já foi dispensado?
        let dismissed, installedPreference;
        try {
            dismissed = localStorage.getItem(DISMISSED_KEY);
            installedPreference = localStorage.getItem(INSTALLED_KEY);
        } catch { /* Storage may be disabled. */ }
        if (dismissed || installedPreference) return;

        // Detectar iOS
        const ua = window.navigator.userAgent;
        const isiOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

        let timer;
        if (isiOS) {
            // No iOS, mostrar guia de Add to Home Screen
            const inSafari = /Safari/.test(ua) && !/CriOS|FxiOS|Chrome/.test(ua);
            if (inSafari) {
                timer = setTimeout(() => setShowBanner(true), 3000);
            }
            return () => clearTimeout(timer);
        }

        // Android / Desktop: capturar beforeinstallprompt
        const handler = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            timer = setTimeout(() => setShowBanner(true), 2000);
        };

        window.addEventListener('beforeinstallprompt', handler);
        const installed = () => { remember(INSTALLED_KEY, '1'); setIsStandalone(true); setShowBanner(false); setDeferredPrompt(null); };
        window.addEventListener('appinstalled', installed);
        return () => { clearTimeout(timer); window.removeEventListener('beforeinstallprompt', handler); window.removeEventListener('appinstalled', installed); };
    }, []);

    useEffect(() => {
        const update = e => setUpdateWorker(e.detail);
        window.addEventListener('pixico-update', update);
        let active = true;
        if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistration().then(registration => { if (active && registration?.waiting) setUpdateWorker(registration.waiting); }).catch(() => {});
        return () => { active = false; window.removeEventListener('pixico-update', update); };
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') remember(INSTALLED_KEY, '1');
        else remember(DISMISSED_KEY);
        setShowBanner(false);
        setDeferredPrompt(null);
    };

    const handleDismiss = () => {
        setShowBanner(false);
        remember(DISMISSED_KEY);
    };

    const handleIOSInstalled = () => {
        remember(INSTALLED_KEY, '1');
        setShowBanner(false);
    };

    if (updateWorker) return <div role="status" className="fixed bottom-4 left-4 right-4 z-[120] bg-black border border-primary p-4 text-white text-center">Uma atualização está disponível. <button className="text-primary underline" onClick={() => { navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true }); updateWorker.postMessage({ type: 'SKIP_WAITING' }); }}>Atualizar agora</button></div>;
    const eligibleRoute = location.pathname === '/' || location.pathname === '/painel';
    if (!showBanner || isStandalone || !eligibleRoute || !atTop || location.hash) return null;

    return <aside className="install-note" aria-label="Instalação do aplicativo">
        {isIOS && instructions && <p>Toque em <Share size={14} className="inline text-primary"/> e selecione “Adicionar à Tela de Início”.</p>}
        <div>
            {isIOS && instructions ? <button onClick={handleIOSInstalled}>Já adicionei</button> :
                <button aria-label={isIOS ? 'Como instalar PIXICO' : 'Instalar'}
                    aria-expanded={isIOS ? instructions : undefined}
                    onClick={isIOS ? () => setInstructions(true) : handleInstall}>
                    <Download size={15}/><span>Instalar PIXICO</span>
                </button>}
            <button aria-label="Fechar" onClick={handleDismiss}><X size={16}/></button>
        </div>
    </aside>
}
