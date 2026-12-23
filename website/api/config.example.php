<?php
// FRACTALSCREEN license server settings.
// 1. Copy this file to config.php (same folder) on your server.
// 2. Fill in your Stripe key below. config.php is never committed to GitHub.

return [
    // Stripe > Developers > API keys. Best: a "restricted key" (starts with rk_live_)
    // with READ access to: Checkout Sessions, Subscriptions. Nothing else is needed.
    // For testing use your test-mode key (rk_test_ / sk_test_).
    'stripe_secret_key' => 'rk_live_REPLACE_ME',

    // Price IDs of the Business plan (Stripe > Product catalog > Business > price ID, starts with price_),
    // so Business customers are recognised. Optional.
    'business_price_ids' => [
        'price_1UpoB5DmX98B3AVjsXz7osav', // Business monthly, test mode
        'price_1UpoBBDmX98B3AVjmnr5ZZbI', // Business yearly, test mode
        'price_1UppA9DmX98B3AVj39K0PEus', // Business monthly, LIVE
        'price_1UppAEDmX98B3AVjvBPtd8bR', // Business yearly, LIVE
    ],
];
