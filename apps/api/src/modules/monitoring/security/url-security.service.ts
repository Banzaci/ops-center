import { Injectable } from '@nestjs/common';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';
import { lookup } from 'node:dns/promises';

export class UnsafeMonitoringUrlError extends Error {}

@Injectable()
export class UrlSecurityService {
  // Reject unsafe URLs before any network connection.
  validateUrl(value: string): URL {
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      throw new UnsafeMonitoringUrlError('Invalid URL');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new UnsafeMonitoringUrlError(
        'Only HTTP and HTTPS are allowed',
      );
    }

    if (url.username || url.password) {
      throw new UnsafeMonitoringUrlError(
        'URL credentials are not allowed',
      );
    }

    if (url.port) {
      throw new UnsafeMonitoringUrlError(
        'Only standard HTTP and HTTPS ports are allowed',
      );
    }

    if (url.hash) {
      throw new UnsafeMonitoringUrlError(
        'URL fragments are not allowed',
      );
    }

    return url;
  }

  // Reject private and special-purpose IP addresses.
  validateAddress(value: string): void {
    if (!isIP(value) || value.includes('%')) {
      throw new UnsafeMonitoringUrlError(
        'Invalid IP address',
      );
    }

    const address = ipaddr.process(value);

    if (address.range() !== 'unicast') {
      throw new UnsafeMonitoringUrlError(
        'Non-public IP addresses are not allowed',
      );
    }

    if (address instanceof ipaddr.IPv4) {
      if (
        address.match(ipaddr.IPv4.parse('192.0.0.0'), 24) ||
        address.match(ipaddr.IPv4.parse('192.88.99.0'), 24)
      ) {
        throw new UnsafeMonitoringUrlError(
          'Special-purpose IPv4 addresses are not allowed',
        );
      }
    }

    if (address instanceof ipaddr.IPv6) {
      if (
        !address.match(ipaddr.IPv6.parse('2000::'), 3) ||
        address.match(ipaddr.IPv6.parse('2001::'), 23) ||
        address.match(ipaddr.IPv6.parse('2002::'), 16) ||
        address.match(ipaddr.IPv6.parse('3fff::'), 20)
      ) {
        throw new UnsafeMonitoringUrlError(
          'Special-purpose IPv6 addresses are not allowed',
        );
      }
    }
  }

  // Resolve and validate every address before allowing a connection.
  async resolveAddresses(url: URL) {
    const hostname = url.hostname.replace(/^\[|\]$/g, '');

    const addresses = await lookup(hostname, {
      all: true,
      order: 'verbatim',
    });

    if (addresses.length === 0) {
      throw new Error('No IP addresses found');
    }

    for (const { address } of addresses) {
      this.validateAddress(address);
    }

    return addresses;
  }
}