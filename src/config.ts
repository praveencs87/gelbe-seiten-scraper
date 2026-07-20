export interface ScraperInput {
    startUrls: Array<{ url: string }>;
    maxItems?: number;
    proxyConfiguration?: {
        useApifyProxy?: boolean;
        apifyProxyGroups?: string[];
        apifyProxyCountry?: string;
    };
}

export interface OutputData {
    url: string;
    name: string;
    phone: string;
    website: string;
    email: string;
    address: string;
    category: string;
    rating: string;
    scrapedAt: string;
}

export const SELECTORS = {
    // Cookie banner
    COOKIE_ACCEPT: '#cmpbntyestxt',

    // Search lists
    LISTING_CARD: 'article.mod-Treffer, article.mod-Treffer--premium',
    PAGINATION_NEXT: 'a.mod-LoadMore--button, a#mod-LoadMore--button',

    // Card specifics
    CARD_NAME: 'h2, [data-wipe-name="Titel"]',
    CARD_CATEGORY: '.d-inline-block.mod-Treffer--besteBranche',
    CARD_ADDRESS: '[data-wipe-name="Adresse"]',
    CARD_PHONE: '.contains-icon-telefon, [data-wipe-name="Telefon"]',
    CARD_WEBSITE: '.contains-icon-homepage, [data-wipe-name="Homepage"]',
    CARD_EMAIL: '.contains-icon-email, [data-wipe-name="Email"]',
    CARD_RATING: '.bewertung__rating__count'
};

export const CONFIG = {
    MAX_RETRIES: 5, 
    REQUEST_TIMEOUT: 60000,
    MAX_CONCURRENCY: 3, 
};
