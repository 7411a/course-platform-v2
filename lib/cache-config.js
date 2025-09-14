// Cache Configuration
export const cacheConfig = {
    api: {
        duration: 5 * 60 * 1000, // 5 minutes
        endpoints: [
            '/api/courses',
            '/api/products',
            '/api/settings/public'
        ]
    },
    static: {
        duration: 24 * 60 * 60 * 1000, // 24 hours
        resources: [
            'images',
            'css',
            'js'
        ]
    },
    dynamic: {
        duration: 1 * 60 * 1000, // 1 minute
        endpoints: [
            '/api/health',
            '/api/system/status'
        ]
    }
};

export function getCacheHeaders(type = 'api') {
    const config = cacheConfig[type];
    return {
        'Cache-Control': `public, max-age=${config.duration / 1000}`,
        'ETag': generateETag(),
        'Last-Modified': new Date().toUTCString()
    };
}

function generateETag() {
    return Math.random().toString(36).substring(2, 15);
}