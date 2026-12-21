// Publishes one read-only Mastra tool backed by a fixed local catalog.
import { createTool } from '@mastra/core/tools';
import { MCPServer } from '@mastra/mcp';
import { z } from 'zod';

const pickupHours = {
  central: 'Monday to Friday, 09:00–17:00',
  riverside: 'Saturday, 10:00–14:00',
};

const getPickupHours = createTool({
  id: 'get_pickup_hours',
  description: 'Look up the opening hours and local time zone for a fictional pickup desk.',
  inputSchema: z.object({ location: z.enum(['central', 'riverside']) }),
  outputSchema: z.object({ location: z.string(), hours: z.string(), timeZone: z.string() }),
  execute: async ({ location }) => ({ location, hours: pickupHours[location], timeZone: 'Africa/Lagos' }),
});

const mcp = new MCPServer({
  id: 'mastra-pickup',
  name: 'Pickup desks',
  version: '1.0.0',
  tools: { get_pickup_hours: getPickupHours },
});

export function serveTools(req, res, url) {
  return mcp.startHTTP({ url, httpPath: '/api/mcp', req, res });
}
