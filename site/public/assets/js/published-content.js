/* Published-content adapter.
 *
 * Browser: loaded as a side-effect module before the page modules, exposing
 * window.ASPublishedContent. Node: require()able for isolated adapter tests.
 *
 * The server response is authoritative. The bundled content.js data is used
 * only when the request fails or returns non-OK. As a safety guard, empty
 * server product/lender arrays do not overwrite bundled defaults.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ASPublishedContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var IMAGE_ALIASES = {
    'home-loan': 'home-loans',
    mortgage: 'mortgage-loans',
    'personal-loan': 'personal-loans',
    'business-loan': 'business-loans',
    'education-loan': 'education-loans',
    'plot-loan': 'plot-and-land-loans',
    'car-loan': 'car-and-two-wheeler-loans',
    'doctor-loan': 'doctor-loans'
  };

  function text(value, fallback) {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    return fallback === undefined ? '' : fallback;
  }

  function array(value) {
    return Array.isArray(value) ? value : [];
  }

  function clone(value) {
    if (value === null || typeof value !== 'object') return value;
    try { return JSON.parse(JSON.stringify(value)); } catch (error) { return value; }
  }

  function slugify(value) {
    return text(value).toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  function normalized(value) {
    return text(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function initials(name) {
    return text(name).trim().split(/\s+/).slice(0, 2)
      .map(function (word) { return word.charAt(0); }).join('').toUpperCase() || 'LN';
  }

  function present(object, key) {
    return object && Object.prototype.hasOwnProperty.call(object, key);
  }

  function strings(value) {
    return array(value).map(function (entry) { return text(entry); }).filter(Boolean);
  }

  function findBy(statics, slug, name) {
    var i;
    for (i = 0; i < statics.length; i += 1) {
      if (slug && statics[i].slug === slug) return statics[i];
    }
    for (i = 0; i < statics.length; i += 1) {
      var label = statics[i].title || statics[i].name;
      if (name && normalized(label) === normalized(name)) return statics[i];
    }
    return {};
  }

  function documents(value) {
    if (!Array.isArray(value)) return null;
    return value.map(function (group) {
      if (typeof group === 'string') return { title: 'Documents', items: [group] };
      if (!group || typeof group !== 'object') return null;
      return {
        title: text(group.title, 'Documents'),
        items: strings(group.items)
      };
    }).filter(Boolean);
  }

  function adaptTestimonials(items) {
    var seen = {};
    return array(items).map(function (item, index) {
      var record = item && typeof item === 'object' ? item : {};
      var quote = text(record.quote);
      if (!quote) return null;
      var published = record.published !== false;
      var location = text(record.location);
      return {
        id: text(record.id, 'TST-' + (index + 1)),
        name: text(record.name, 'Customer'),
        quote: quote,
        product: text(record.product, 'Financial services'),
        source: text(record.source, location ? 'Customer feedback - ' + location : 'Customer feedback'),
        location: location,
        rating: Number(record.rating) || 0,
        published: published,
        googleReviewId: text(record.googleReviewId)
      };
    }).filter(function (item) {
      if (!item || !item.published) return false;
      var key = item.googleReviewId ? 'gid:' + item.googleReviewId : ('nq:' + text(item.name).toLowerCase().replace(/\s+/g,' ').trim() + '|' + text(item.quote).toLowerCase().replace(/\s+/g,' ').trim());
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }


  function adaptProducts(items, statics) {
    return array(items).map(function (raw, index) {
      var record = raw && typeof raw === 'object' ? raw : {};
      var name = text(record.name || record.title || record.shortTitle);
      if (!name && !record.slug) return null;
      var slug = text(record.slug) || slugify(name);
      var base = findBy(statics, slug, name);
      var bullets = present(record, 'bullets') ? strings(record.bullets)
        : (present(record, 'points') ? strings(record.points) : clone(base.bullets || []));
      var points = present(record, 'points') ? strings(record.points) : clone(base.points || []);
      var docGroups = documents(record.documents);
      return Object.assign({}, clone(base), clone(record), {
        id: text(record.id, base.id || 'PRD-' + (index + 1)),
        slug: slug || base.slug || slugify(name),
        name: name || text(base.name || base.title),
        title: text(record.title || record.name || base.title, name),
        shortTitle: text(record.shortTitle || base.shortTitle || name, name),
        tag: text(record.tag || record.category || base.tag, 'Explore'),
        description: text(record.description, base.description || ''),
        bestFor: text(record.bestFor, base.bestFor || ''),
        commonUse: text(record.commonUse, base.commonUse || ''),
        bullets: bullets,
        points: points.length ? points : bullets,
        detailOverview: text(record.detailOverview || record.description, base.detailOverview || ''),
        documents: docGroups === null ? clone(base.documents || []) : docGroups,
        disclaimer: text(record.disclaimer, base.disclaimer || 'Subject to lender policy.')
      });
    }).filter(Boolean);
  }

  function adaptLenders(items, statics) {
    var bySlug = {};
    var byName = {};
    statics.forEach(function (lender) {
      if (lender.slug) bySlug[lender.slug] = lender;
      byName[normalized(lender.name)] = lender;
    });

    return array(items).map(function (raw, index) {
      var record = raw && typeof raw === 'object' ? raw : {};
      var name = text(record.name || record.n);
      if (!name) return null;
      var slug = text(record.slug) || slugify(name) || text(record.id, 'LND-' + (index + 1));
      var base = bySlug[slug] || byName[normalized(name)] || {};
      var category = text(record.category || record.c, base.category || 'nbfc').toLowerCase();
      if (['psu', 'private', 'nbfc'].indexOf(category) === -1) category = 'nbfc';
      var mark = text(record.monogram || record.i || record.initials, base.initials || initials(name));
      var color = text(record.color || record.k, base.color || '#163968');
      if (!/^#[0-9a-f]{3,8}$/i.test(color)) color = '#163968';
      var order = Number(record.order);
      return Object.assign({}, clone(base), clone(record), {
        id: text(record.id, base.id || 'LND-' + (index + 1)),
        slug: slug,
        name: name,
        category: category,
        initials: mark,
        monogram: mark,
        color: color,
        logo: text(record.logo || record.image || record.logoUrl || record.img, base.logo || ''),
        rate: text(record.rate || record.r, 'On request'),
        emi: text(record.emi),
        tenure: text(record.tenure || record.t, 'As per lender policy'),
        amount: text(record.amount || record.amt, 'As per profile'),
        fee: text(record.fee, 'As per lender policy'),
        benefits: present(record, 'benefits') ? strings(record.benefits)
          : (present(record, 'b') ? strings(record.b) : clone(base.benefits || [])),
        products: present(record, 'products') ? strings(record.products)
          : (present(record, 'p') ? strings(record.p) : clone(base.products || [])),
        active: record.active !== false,
        published: record.published !== false,
        order: Number.isFinite(order) ? order : (index + 1)
      });
    }).filter(Boolean).sort(function (a, b) { return a.order - b.order; });
  }

  function adaptGallery(items) {
    return array(items).map(function (item, index) {
      var record = item && typeof item === 'object' ? item : {};
      var src = text(record.src);
      if (!src) return null;
      return {
        id: text(record.id, 'GAL-' + (index + 1)),
        src: src,
        caption: text(record.caption, 'Poster'),
        alt: text(record.alt, text(record.caption, 'Poster'))
      };
    }).filter(Boolean);
  }

  function adaptPosts(items) {
    return array(items).map(function (item, index) {
      var record = item && typeof item === 'object' ? item : {};
      var title = text(record.title);
      if (!title) return null;
      return Object.assign({}, clone(record), {
        id: text(record.id, 'POST-' + (index + 1)),
        title: title,
        excerpt: text(record.excerpt),
        category: text(record.category),
        date: text(record.date),
        slug: text(record.slug, slugify(title)),
        published: record.published !== false
      });
    }).filter(Boolean);
  }

  function adaptContent(payload) {
    var data = payload && typeof payload === 'object' ? payload : {};
    var out = {
      images: data.images && typeof data.images === 'object' && !Array.isArray(data.images)
        ? clone(data.images) : {},
      updatedAt: text(data.updatedAt),
      source: data && data.scope === 'public' ? 'server' : 'static'
    };
    if (Array.isArray(data.testimonials)) out.testimonials = adaptTestimonials(data.testimonials);
    if (Array.isArray(data.products)) out.products = adaptProducts(data.products, array(data.__statics && data.__statics.products));
    if (Array.isArray(data.lenders)) out.lenders = adaptLenders(data.lenders, array(data.__statics && data.__statics.lenders));
    if (Array.isArray(data.gallery)) out.gallery = adaptGallery(data.gallery);
    if (Array.isArray(data.posts)) out.posts = adaptPosts(data.posts);
    return out;
  }

  function replace(target, items) {
    if (!Array.isArray(target)) return;
    target.splice.apply(target, [0, target.length].concat(items));
  }

  function imageTarget(key, content) {
    var images = content.IMAGES;
    if (!images) return null;
    var bag = images.products;
    if (bag && present(bag, key)) return { bag: bag, key: key };
    bag = images.guides;
    if (bag && present(bag, key)) return { bag: bag, key: key };

    var slug = IMAGE_ALIASES[key] || key;
    if (images.products && present(images.products, slug)) {
      return { bag: images.products, key: slug };
    }
    if (images.guides && present(images.guides, slug)) {
      return { bag: images.guides, key: slug };
    }
    var stripped = String(key).replace(/-1200\.(?:jpg|webp|png)$/i, '')
      .replace(/-800\.(?:jpg|webp|png)$/i, '').replace(/^guide-/, '');
    if (images.products && present(images.products, stripped)) {
      return { bag: images.products, key: stripped };
    }
    if (images.guides && present(images.guides, stripped)) {
      return { bag: images.guides, key: stripped };
    }
    return null;
  }

  function apply(content, adapted) {
    if (!content) return;
    // Products/lenders: keep bundled defaults if server returns empty, to avoid
    // blank catalogs on fresh DB deployments. Other collections remain authoritative.
    if (Array.isArray(adapted.products) && adapted.products.length) replace(content.PRODUCTS, adapted.products);
    if (Array.isArray(adapted.testimonials)) replace(content.TESTIMONIALS, adapted.testimonials);
    if (Array.isArray(adapted.lenders) && adapted.lenders.length) replace(content.LENDERS, adapted.lenders);
    if (Array.isArray(adapted.gallery)) replace(content.GALLERY, adapted.gallery);
    if (Array.isArray(adapted.posts)) replace(content.POSTS, adapted.posts);

    Object.keys(adapted.images).forEach(function (key) {
      var value = adapted.images[key];
      var target = imageTarget(key, content);
      if (target) target.bag[target.key] = value;

      var productKey = IMAGE_ALIASES[key] || key;
      var home = content.HOME_LOAN_IMAGES && content.HOME_LOAN_IMAGES[productKey];
      if (home && typeof home === 'object') home.file = value;
    });
  }

  function load(content, options) {
    var opts = options || {};
    var fetchFn = opts.fetch || (typeof fetch === 'function' ? fetch : null);
    var documentRef = opts.document || (typeof document !== 'undefined' ? document : null);
    // Snapshot the bundled baseline before any mutation so a failed request can
    // restore it exactly rather than inheriting a previous server payload.
    var baseline = {
      products: clone((content && content.PRODUCTS) || []),
      testimonials: clone((content && content.TESTIMONIALS) || []),
      lenders: clone((content && content.LENDERS) || []),
      gallery: clone((content && content.GALLERY) || []),
      posts: clone((content && content.POSTS) || []),
      images: clone((content && content.IMAGES) || {}),
      homeImages: clone((content && content.HOME_LOAN_IMAGES) || {})
    };

    function fallback(reason) {
      apply(content, adaptContent(Object.assign({ scope: 'static' }, baseline, {
        __statics: { products: baseline.products, lenders: baseline.lenders }
      })));
      var result = { source: 'static', reason: reason || 'unavailable' };
      if (documentRef && documentRef.documentElement) {
        documentRef.documentElement.setAttribute('data-content-source', 'static');
      }
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[published-content] using bundled content: ' + result.reason);
      }
      return result;
    }

    if (typeof fetchFn !== 'function') return Promise.resolve(fallback('fetch unavailable'));

    var timeoutMs = opts.timeout || 3500;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = null;
    var signal = controller ? controller.signal : undefined;
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      var nativeTimeout = AbortSignal.timeout(timeoutMs);
      signal = (controller && typeof AbortSignal.any === 'function')
        ? AbortSignal.any([controller.signal, nativeTimeout])
        : nativeTimeout;
    } else if (controller) {
      timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    }

    return fetchFn('/api/content', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
      signal: signal
    }).then(function (response) {
      if (!response.ok) throw new Error('content request failed (' + response.status + ')');
      return response.json();
    }).then(function (payload) {
      if (!payload || payload.scope !== 'public') throw new Error('unexpected content response');
      // The statics are supplied by the caller so this file stays testable in
      // Node without ES module imports.
      var request = Object.assign({}, payload, {
        __statics: { products: baseline.products, lenders: baseline.lenders }
      });
      var adapted = adaptContent(request);
      apply(content, adapted);
      var result = { source: 'server', updatedAt: adapted.updatedAt };
      if (documentRef && documentRef.documentElement) {
        documentRef.documentElement.setAttribute('data-content-source', 'server');
      }
      return result;
    }).catch(function (error) {
      return fallback(error && error.message ? error.message : 'content request failed');
    }).then(function (result) {
      if (timer) clearTimeout(timer);
      return result;
    });
  }

  return {
    adaptContent: adaptContent,
    apply: apply,
    load: load,
    slugify: slugify,
    imageTarget: imageTarget
  };
});
