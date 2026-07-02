export default function normalizeResponse(req, res, next) {
  const originalJson = res.json;

  res.json = function (body) {
    // If body is already normalized, pass it through
    if (
      body &&
      typeof body === 'object' &&
      'success' in body &&
      'data' in body &&
      'error' in body
    ) {
      return originalJson.call(this, body);
    }

    let success = true;
    let data = body;
    let error = null;

    if (body && typeof body === 'object') {
      // Loose check for success (could be boolean or "true" / "false" string)
      if ('success' in body) {
        const rawSuccess = body.success;
        success = rawSuccess === true || rawSuccess === 'true';
      }

      // Check for error indicators
      if ('error' in body && body.error) {
        success = false;
        error = typeof body.error === 'string' ? body.error : JSON.stringify(body.error);
      }

      // If we have data wrapped inside specific containers, unpack it
      if ('payload' in body) {
        data = body.payload;
      } else if ('results' in body) {
        data = body.results;
      } else if ('data' in body) {
        // Unpack only if data was a wrapping container alongside success/error
        if ('success' in body || 'error' in body) {
          data = body.data;
        }
      }
    } else if (body === null || body === undefined) {
      data = null;
    }

    // Form standard response shape
    const normalized = {
      success,
      data: success ? data : null,
      error: success ? null : (error || 'Unknown upstream error')
    };

    return originalJson.call(this, normalized);
  };

  next();
}
