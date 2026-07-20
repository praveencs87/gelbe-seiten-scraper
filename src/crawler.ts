import { PlaywrightCrawler } from 'crawlee';
import { Actor } from 'apify';
import { ScraperInput, CONFIG, SELECTORS } from './config.js';
import { handleSearchCards } from './handlers/detailHandler.js';

export async function createCrawler(input: ScraperInput) {
    const state = { extractedCount: 0 };
    
    const { chromium } = await import('playwright');
    
    return new PlaywrightCrawler({
        proxyConfiguration: await Actor.createProxyConfiguration(
            input.proxyConfiguration || { useApifyProxy: true }
        ),
        
        maxConcurrency: CONFIG.MAX_CONCURRENCY,
        maxRequestRetries: CONFIG.MAX_RETRIES,
        requestHandlerTimeoutSecs: CONFIG.REQUEST_TIMEOUT / 1000,
        
        browserPoolOptions: {
            useFingerprints: true, 
        },
        
        launchContext: {
            launcher: chromium,
            launchOptions: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-blink-features=AutomationControlled',
                ],
            },
        },

        requestHandler: async (context: any) => {
            const { request, page, log, enqueueLinks } = context;
            
            if (input.maxItems && state.extractedCount >= input.maxItems) {
                log.info('Max items reached, skipping request.');
                return;
            }

            log.info(`Processing Gelbe Seiten page: ${request.url}`);

            // Handle Cookie Banners
            try {
                const acceptBtn = await page.locator(SELECTORS.COOKIE_ACCEPT).first();
                if (await acceptBtn.isVisible({ timeout: 3000 })) {
                    log.info('Found cookie consent banner, clicking accept...');
                    await acceptBtn.click();
                    await page.waitForTimeout(1000);
                }
            } catch (e) {
                // Banner might not appear
            }

            try {
                await page.waitForLoadState('networkidle', { timeout: 15000 });
            } catch (e) {
                log.warning('Network idle timeout.');
            }

            // Gelbe Seiten search results contain almost all necessary lead data directly on the card.
            // We extract in-place to save bandwidth and reduce PPE overhead.
            await handleSearchCards(context, input, state);

            // Pagination logic
            if (!input.maxItems || state.extractedCount < input.maxItems) {
                try {
                    const nextUrl = await page.evaluate((selector: string) => {
                        const btn = document.querySelector(selector);
                        return btn ? (btn as HTMLAnchorElement).href : null;
                    }, SELECTORS.PAGINATION_NEXT);
                    
                    if (nextUrl) {
                        log.info(`Enqueuing next search page: ${nextUrl}`);
                        await enqueueLinks({
                            urls: [nextUrl],
                            label: 'SEARCH'
                        });
                    } else {
                        log.info('No next page button found.');
                    }
                } catch (e) {
                    log.warning('Could not process pagination.');
                }
            }
        },

        failedRequestHandler: async ({ request, log }: any, error: any) => {
            log.error(`Request failed completely: ${request.url}`, {
                error: error.message,
            });
        },
    });
}
