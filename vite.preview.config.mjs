const allowedHost = process.env.PREVIEW_ALLOWED_HOST || 'localhost';

export default {
  preview: {
    allowedHosts: [allowedHost],
  },
};
