export function GET() {
  return Response.json(
    {
      ok: true,
      service: 'cash-cow-free-edition',
      vipAccess: false,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
