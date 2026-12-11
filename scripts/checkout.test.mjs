import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('a direct POST cannot start checkout with the deployed default config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'brand-checkout-'));
  try {
    copyFileSync('src/prices.json', join(dir, 'prices.json'));
    copyFileSync('src/api/lib.php', join(dir, 'lib.php'));
    copyFileSync('src/api/pay.php', join(dir, 'pay.php'));
    writeFileSync(join(dir, 'config.php'), '<?php return [];');
    const output = execFileSync(
      'php',
      [
        '-r',
        `register_shutdown_function(fn() => print "\\n" . http_response_code());
        $_SERVER['REQUEST_METHOD'] = 'POST';
        require 'pay.php';`,
      ],
      { cwd: dir, env: { ...process.env, BM_PRIVATE_DIR: dir }, encoding: 'utf8' },
    );
    const [body, status] = output.split('\n');
    assert.equal(status, '403');
    assert.equal(
      JSON.parse(body).error,
      'Онлайн-оплата закрыта. За записями обратитесь к менеджеру.',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
