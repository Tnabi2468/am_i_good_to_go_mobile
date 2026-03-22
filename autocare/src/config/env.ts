const ENV = {
  dev: {
    API_BASE_URL: 'http://192.168.1.237:8080',
  },
  prod: {
    API_BASE_URL: 'https://your-domain.com',
  },
};

export const API_BASE_URL = __DEV__ ? ENV.dev.API_BASE_URL : ENV.prod.API_BASE_URL;
