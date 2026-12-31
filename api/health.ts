export function GET() {
  return Response.json(
    {
      ok: true,
      service: 'cash-cow-unlocked-edition',
      vipUnlocked: true,
      lockedTiersRemoved: true,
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
