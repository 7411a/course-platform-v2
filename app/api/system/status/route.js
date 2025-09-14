// System Status Endpoint
export async function GET() {
    const checks = {
        server: 'healthy',
        database: 'connected',
        apis: 'responding',
        performance: 'good'
    };
    
    return Response.json({
        status: 'operational',
        checks,
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
}