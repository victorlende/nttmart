(function($) {

  "use strict";

  var productsData = window.PRODUCTS_DATA || [];
  var productsBySlug = {};
  var defaultProductSlug = '';

  var slugifyProductName = function(name) {
    return (name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  var formatCurrency = function(value) {
    if (isNaN(value)) {
      return 'Rp0';
    }
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(value);
  }

  var buildRatingStars = function(rating) {
    var html = '';
    var rounded = Math.max(0, Math.min(5, rating || 0));
    for (var i = 1; i <= 5; i++) {
      var icon = '#star-full';
      var color = 'text-body-tertiary';
      if (rounded >= i) {
        color = 'text-warning';
      } else if (rounded + 0.5 >= i) {
        icon = '#star-half';
        color = 'text-warning';
      }
      html += '<svg width="18" height="18" class="' + color + '"><use xlink:href="' + icon + '"></use></svg>';
    }
    return html;
  }

  var mapProductData = function() {
    if (!productsData || !productsData.length) {
      return;
    }
    defaultProductSlug = productsData[0].slug || slugifyProductName(productsData[0].name);
    productsData.forEach(function(product) {
      if (!product.slug) {
        product.slug = slugifyProductName(product.name);
      }
      productsBySlug[product.slug] = product;
    });
  }

  var hydrateProductCards = function() {
    if (!productsData.length) {
      return;
    }
    var $items = $('.product-item');
    if (!$items.length) {
      return;
    }
    $items.each(function(index) {
      var product = productsData[index % productsData.length];
      if (!product) {
        return;
      }
      var slug = product.slug;
      var $item = $(this);
      $item.attr('data-product-slug', slug);
      var coverImage = (product.images && product.images.length) ? product.images[0] : null;
      if (coverImage) {
        $item.find('figure img').first().attr('src', coverImage.src).attr('alt', coverImage.alt || product.name);
      }
      $item.find('figure a').each(function() {
        var $anchor = $(this);
        var destination = 'product-single.html?product=' + slug;
        $anchor.attr('href', destination);
        $anchor.off('click.productNav').on('click.productNav', function() {
          localStorage.setItem('selectedProductSlug', slug);
        });
      });
      $item.find('h3').first().text(product.name);
      var $rating = $item.find('.rating').first();
      if ($rating.length) {
        $rating.html(buildRatingStars(product.rating));
        var $reviewText = $rating.parent().find('span').not($rating).first();
        if ($reviewText.length) {
          $reviewText.text(product.reviews ? '(' + product.reviews + ')' : '');
        }
      }
      var $oldPrice = $item.find('del').first();
      var $currentPrice = $item.find('.text-dark.fw-semibold').first();
      if ($currentPrice.length) {
        $currentPrice.text(formatCurrency(product.price));
      }
      if ($oldPrice.length) {
        if (product.oldPrice) {
          $oldPrice.text(formatCurrency(product.oldPrice)).show();
        } else {
          $oldPrice.text('').hide();
        }
      }
      var $discount = $item.find('.badge.border.border-dark-subtle').first();
      if ($discount.length) {
        if (product.discountLabel) {
          $discount.text(product.discountLabel).show();
        } else {
          $discount.text('').hide();
        }
      }
    });
  }

  var renderHighlightList = function($target, list) {
    if (!$target.length) {
      return;
    }
    $target.empty();
    if (!list || !list.length) {
      $target.append('<li class="text-muted">Belum ada highlight produk.</li>');
      return;
    }
    list.forEach(function(item) {
      $target.append('<li class="d-flex align-items-start gap-2 mb-2"><svg width="16" height="16" class="text-success mt-1"><use xlink:href="#check"></use></svg><span>' + item + '</span></li>');
    });
  }

  var renderLongDescription = function($target, paragraphs) {
    if (!$target.length) {
      return;
    }
    $target.empty();
    if (!paragraphs || !paragraphs.length) {
      $target.append('<p>Deskripsi detail akan segera tersedia.</p>');
      return;
    }
    paragraphs.forEach(function(text) {
      $target.append('<p class="mb-3">' + text + '</p>');
    });
  }

  var renderSpecs = function($target, specs) {
    if (!$target.length) {
      return;
    }
    $target.empty();
    if (!specs || !specs.length) {
      $target.append('<dt class="col-12 text-muted">Belum ada spesifikasi.</dt>');
      return;
    }
    specs.forEach(function(spec) {
      $target.append('<dt class="col-5 fw-semibold">' + (spec.label || '-') + '</dt><dd class="col-7 text-muted">' + (spec.value || '-') + '</dd>');
    });
  }

  var renderTags = function($target, tags) {
    if (!$target.length) {
      return;
    }
    $target.empty();
    if (!tags || !tags.length) {
      $target.append('<span class="badge text-bg-light text-muted">Belum ada tag</span>');
      return;
    }
    tags.forEach(function(tag) {
      $target.append('<span class="badge bg-dark-subtle text-dark rounded-pill px-3">' + tag + '</span>');
    });
  }

  var renderProductGallery = function(images, productName) {
    var $largeWrapper = $('#product-large-slides').empty();
    if (!images || !images.length) {
      $largeWrapper.append('<div class="swiper-slide bg-light p-5 text-center rounded-4">Foto produk belum tersedia</div>');
      return;
    }
    var image = images[0];
    var alt = image.alt || productName;
    $largeWrapper.append(
      '<div class="swiper-slide bg-white p-4 text-center">' +
        '<img src="' + image.src + '" alt="' + alt + '" class="img-fluid">' +
      '</div>'
    );
  }

  var renderProductDetailPage = function() {
    if (!$('#product-details').length) {
      return;
    }
    var params = new URLSearchParams(window.location.search);
    var slug = params.get('product') || localStorage.getItem('selectedProductSlug') || defaultProductSlug;
    if (!slug || !productsBySlug[slug]) {
      slug = defaultProductSlug;
    }
    var product = productsBySlug[slug];
    if (!product) {
      return;
    }

    $('#product-title').text(product.name || 'Produk Lokal');
    document.title = (product.name ? product.name + ' - ' : '') + 'NTT Mart';
    $('#product-breadcrumb-current').text(product.name || 'Detail Produk');
    $('#product-category').text(product.category || 'Produk Lokal');
    $('#product-breadcrumb-category').text(product.category || 'Produk').attr('href', '#');
    $('#product-sku').text('SKU: ' + (product.sku || '-'));
    $('#product-stock').text(product.stock || 'Stok Terbatas');
    $('#product-short-desc').text(product.shortDesc || '');
    $('#product-review-count').text(product.reviews ? '(' + product.reviews + ' ulasan)' : '');
    $('#product-rating').html(buildRatingStars(product.rating));
    $('#product-price-current').text(formatCurrency(product.price));

    if (product.oldPrice) {
      $('#product-price-old').text(formatCurrency(product.oldPrice)).show();
    } else {
      $('#product-price-old').text('').hide();
    }

    if (product.discountLabel) {
      $('#product-discount').text(product.discountLabel).show();
    } else {
      $('#product-discount').text('').hide();
    }

    $('#product-shipping').text(product.shipping || 'Pengiriman akan diinformasikan oleh penjual.');
    $('#product-origin').text(product.origin || 'Produk asli mitra UMKM lokal.');

    renderHighlightList($('#product-highlights'), product.highlights);
    renderLongDescription($('#product-long-desc'), product.longDesc);
    renderSpecs($('#product-specs'), product.specs);
    renderTags($('#product-tags'), product.tags);
    renderProductGallery(product.images, product.name);
  }

  var initPreloader = function() {
    $(document).ready(function($) {
    var Body = $('body');
        Body.addClass('preloader-site');
    });
    $(window).load(function() {
        $('.preloader-wrapper').fadeOut();
        $('body').removeClass('preloader-site');
    });
  }

  // init Chocolat light box
	var initChocolat = function() {
		Chocolat(document.querySelectorAll('.image-link'), {
		  imageSize: 'contain',
		  loop: true,
		})
	}

  var initSwiper = function() {

    var swiper = new Swiper(".main-swiper", {
      speed: 500,
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
      },
    });

    var category_swiper = new Swiper(".category-carousel", {
      slidesPerView: 8,
      spaceBetween: 30,
      speed: 500,
      navigation: {
        nextEl: ".category-carousel-next",
        prevEl: ".category-carousel-prev",
      },
      breakpoints: {
        0: {
          slidesPerView: 2,
        },
        768: {
          slidesPerView: 3,
        },
        991: {
          slidesPerView: 5,
        },
        1500: {
          slidesPerView: 8,
        },
      }
    });

    $(".products-carousel").each(function(){
      var $el_id = $(this).attr('id');

      var products_swiper = new Swiper("#"+$el_id+" .swiper", {
        slidesPerView: 5,
        spaceBetween: 30,
        speed: 500,
        navigation: {
          nextEl: "#"+$el_id+" .products-carousel-next",
          prevEl: "#"+$el_id+" .products-carousel-prev",
        },
        breakpoints: {
          0: {
            slidesPerView: 1,
          },
          768: {
            slidesPerView: 3,
          },
          991: {
            slidesPerView: 4,
          },
          1500: {
            slidesPerView: 5,
          },
        }
      });

    });


    var large_slider = new Swiper(".product-large-slider", {
      slidesPerView: 1,
      // autoplay: true,
      spaceBetween: 0,
      effect: 'fade',
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
      },
    });
  }

  // input spinner
  var initProductQty = function(){

    $('.product-qty').each(function(){
      
      var $el_product = $(this);
      var quantity = 0;
      
      $el_product.find('.quantity-right-plus').click(function(e){
        e.preventDefault();
        quantity = parseInt($el_product.find('#quantity').val());
        $el_product.find('#quantity').val(quantity + 1);
      });

      $el_product.find('.quantity-left-minus').click(function(e){
        e.preventDefault();
        quantity = parseInt($el_product.find('#quantity').val());
        if(quantity>0){
          $el_product.find('#quantity').val(quantity - 1);
        }
      });

    });

  }

  // init jarallax parallax
  var initJarallax = function() {
    jarallax(document.querySelectorAll(".jarallax"));

    jarallax(document.querySelectorAll(".jarallax-keep-img"), {
      keepImg: true,
    });
  }

  // document ready
  $(document).ready(function() {
    
    mapProductData();
    hydrateProductCards();
    renderProductDetailPage();
    initPreloader();
    initSwiper();
    initProductQty();
    initJarallax();
    initChocolat();

  }); // End of a document

})(jQuery);
