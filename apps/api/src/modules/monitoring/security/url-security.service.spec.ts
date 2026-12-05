import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  UrlSecurityService,
  UnsafeMonitoringUrlError,
} from './url-security.service.js';

const { lookupMock } = vi.hoisted(() => ({
  lookupMock: vi.fn(),
}));

vi.mock('node:dns/promises', () => ({
  lookup: lookupMock,
}));

describe('UrlSecurityService', () => {
  const service = new UrlSecurityService();

  beforeEach(() => {
    lookupMock.mockReset();
  });

  describe('URL validation', () => {
    // Accept supported protocols and standard ports.
    it.each([
      'https://example.com/health',
      'http://example.com/health',
      'https://example.com:443/health',
      'http://example.com:80/health',
    ])('should accept %s', (url) => {
      expect(service.validateUrl(url)).toBeInstanceOf(URL);
    });

    // Reject malformed or unsupported URLs.
    it.each([
      'invalid-url',
      'ftp://example.com',
      'file:///example.txt',
      'https://example.com:8080',
      'https://user:password@example.com',
      'https://example.com/health#section',
    ])('should reject %s', (url) => {
      expect(() => service.validateUrl(url))
        .toThrow(UnsafeMonitoringUrlError);
    });
  });

  describe('IP address validation', () => {
    // Accept public IPv4 and IPv6 addresses.
    it.each([
      '8.8.8.8',
      '1.1.1.1',
      '2606:4700:4700::1111',
    ])('should accept %s', (address) => {
      expect(() => service.validateAddress(address))
        .not.toThrow();
    });

    // Prevent connections to private and reserved networks.
    it.each([
      '127.0.0.1',
      '10.0.0.1',
      '172.16.0.1',
      '192.168.1.1',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '192.0.0.1',
      '192.88.99.1',
      '192.0.2.1',
      '::1',
      '::',
      'fc00::1',
      'fe80::1',
      '2001:db8::1',
      '::ffff:127.0.0.1',
      'invalid-ip',
    ])('should reject %s', (address) => {
      expect(() => service.validateAddress(address))
        .toThrow(UnsafeMonitoringUrlError);
    });
  });

  describe('DNS resolution', () => {
    const url = new URL('https://example.com/health');

    // Return addresses only after successful validation.
    it('should resolve public addresses', async () => {
      const addresses = [
        { address: '8.8.8.8', family: 4 },
        { address: '2606:4700:4700::1111', family: 6 },
      ];

      lookupMock.mockResolvedValue(addresses);

      expect(await service.resolveAddresses(url))
        .toEqual(addresses);

      expect(lookupMock).toHaveBeenCalledWith(
        'example.com',
        {
          all: true,
          order: 'verbatim',
        },
      );
    });

    // Reject domains resolving to private addresses.
    it('should reject private DNS addresses', async () => {
      lookupMock.mockResolvedValue([
        { address: '192.168.1.1', family: 4 },
      ]);

      await expect(service.resolveAddresses(url))
        .rejects.toThrow(UnsafeMonitoringUrlError);
    });

    // Reject the entire result when any address is unsafe.
    it('should reject mixed public and private addresses', async () => {
      lookupMock.mockResolvedValue([
        { address: '8.8.8.8', family: 4 },
        { address: '192.168.1.1', family: 4 },
      ]);

      await expect(service.resolveAddresses(url))
        .rejects.toThrow(UnsafeMonitoringUrlError);
    });

    // Prevent connections when no address can be resolved.
    it('should reject empty DNS results', async () => {
      lookupMock.mockResolvedValue([]);

      await expect(service.resolveAddresses(url))
        .rejects.toThrow('No IP addresses found');
    });

    // Preserve DNS errors for the monitoring executor.
    it('should handle DNS failures', async () => {
      lookupMock.mockRejectedValue(
        new Error('DNS lookup failed'),
      );

      await expect(service.resolveAddresses(url))
        .rejects.toThrow('DNS lookup failed');
    });
  });
});