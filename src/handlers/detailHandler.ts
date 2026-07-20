import { Actor } from 'apify';
import { ScraperInput, OutputData, SELECTORS } from '../config.js';

export async function handleSearchCards(
    context: any,
    input: ScraperInput,
    state: { extractedCount: number }
): Promise<void> {
    const { page, request, log } = context;

    log.info(`Extracting Gelbe Seiten Leads from: ${request.url}`);

    try {
        await page.waitForSelector(SELECTORS.LISTING_CARD, { timeout: 15000 });
    } catch (e) {
        log.warning(`Timeout waiting for business cards on ${request.url}`);
    }

    const cards = await page.locator(SELECTORS.LISTING_CARD).all();
    
    log.info(`Found ${cards.length} business cards on page.`);

    for (const card of cards) {
        if (input.maxItems && state.extractedCount >= input.maxItems) {
            log.info('Max items reached. Stopping extraction.');
            break;
        }

        const name = await card.locator(SELECTORS.CARD_NAME).first().textContent().catch(() => '') || '';
        const category = await card.locator(SELECTORS.CARD_CATEGORY).first().textContent().catch(() => '') || '';
        const addressRaw = await card.locator(SELECTORS.CARD_ADDRESS).first().textContent().catch(() => '') || '';
        
        // Clean up address (Gelbe Seiten often uses spans and newlines for addresses)
        const address = addressRaw.replace(/\s+/g, ' ').trim();
        
        const phone = await card.locator(SELECTORS.CARD_PHONE).first().textContent().catch(() => '') || '';
        
        // Website is usually an href
        let website = '';
        try {
            const websiteEl = card.locator(SELECTORS.CARD_WEBSITE).first();
            if (await websiteEl.count() > 0) {
                 website = await websiteEl.getAttribute('href') || '';
            }
        } catch(e) {}
        
        // Email is usually an href mailto:
        let email = '';
        try {
            const emailEl = card.locator(SELECTORS.CARD_EMAIL).first();
            if (await emailEl.count() > 0) {
                 const href = await emailEl.getAttribute('href') || '';
                 email = href.replace('mailto:', '').trim();
            }
        } catch(e) {}

        const rating = await card.locator(SELECTORS.CARD_RATING).first().textContent().catch(() => '') || '';

        const data: OutputData = {
            url: request.url, // Source URL
            name: name.trim(),
            phone: phone.trim(),
            website: website.trim(),
            email: email,
            address,
            category: category.trim(),
            rating: rating.trim(),
            scrapedAt: new Date().toISOString(),
        };

        if (data.name) {
            await Actor.pushData(data);
            await Actor.charge({ eventName: 'lead-extracted', count: 1 });
            state.extractedCount++;
            log.info(`✅ SAVED Lead: ${data.name} (${state.extractedCount}/${input.maxItems || 'unlimited'})`);
        }
    }
}
