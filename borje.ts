import { setupSimulator } from './simulator';

document.addEventListener('DOMContentLoaded', () => {
    // Från Börjes sida ska appen bara visa Börje och Bootcampen.
    setupSimulator('?valj=bootcamp&fran=borje', { bootcamp: true });

    // Den som sparar plats (minskad rörelse) slipper filmen som rullar av sig själv.
    const film = document.querySelector<HTMLVideoElement>('.b-telefon video');
    if (film && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        film.removeAttribute('autoplay');
        film.pause();
        film.controls = true;
    }
});

// Tratten: räkna besöket (samma räknare som kostloggen.se, inga kakor).
try {
    if (!navigator.webdriver) {
        const url = 'https://us-central1-flexibel-kostkollen.cloudfunctions.net/trackFunnelEvent';
        const body = JSON.stringify({ step: 'landing_visit' });
        const sent = typeof navigator.sendBeacon === 'function'
            && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }));
        if (!sent) {
            fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
        }
    }
} catch {
    // Räkningen får aldrig påverka sidan.
}
