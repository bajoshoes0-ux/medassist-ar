import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// PROMPT 13: route pages are lazy chunks; under parallel test load the
// default 1s findBy* timeout flaked (1/234 in the QA baseline run while
// the same file passed alone). 5s keeps assertions identical, just patient.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
});
