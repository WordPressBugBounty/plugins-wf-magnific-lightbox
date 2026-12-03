(function($) {

  'use strict';

  // Lightbox texts. Error messages are fixed plain-text strings.
  var WfmlTexts = {
    tClose: 'Close (Esc)',
    tLoading: 'Loading...',
    tPrev: 'Previous (Left arrow key)',
    tNext: 'Next (Right arrow key)',
    tCounter: '%curr% of %total%',
    tImageError: 'The image could not be loaded.',
    tAjaxError: 'The content could not be loaded.'
  };

  if (typeof(WfmlOptions) !== 'undefined' && WfmlOptions.lang) {
    // Load translations (if any). Loaded after jquery.magnific-popup.js and before first initialization code.
    if (WfmlOptions.lang == 'de') {
      WfmlTexts = {
        tClose: 'Schließen (Esc)',
        tLoading: 'Laden...',
        tPrev: 'Vorheriges Bild (Linke Pfeiltaste)',
        tNext: 'Nächstes Bild (Rechte Pfeiltaste)',
        tCounter: '%curr% von %total%',
        tImageError: 'Das Bild konnte nicht geladen werden.',
        tAjaxError: 'Der Inhalt konnte nicht geladen werden.'
      };
    } else if (WfmlOptions.lang == 'it') {
      WfmlTexts = {
        tClose: 'Chiudi (Esc)',
        tLoading: 'Caricamento...',
        tPrev: 'Precedente',
        tNext: 'Successiva',
        tCounter: '%curr% di %total%',
        tImageError: 'Non è possibile caricare l\'immagine.',
        tAjaxError: 'Non è possibile caricare il contenuto.'
      };
    } else if (WfmlOptions.lang == 'fr') {
      WfmlTexts = {
        tClose: 'Fermer (Esc)',
        tLoading: 'Chargement...',
        tPrev: 'Image précédente (flèche gauche)',
        tNext: 'Image suivante (flèche droite)',
        tCounter: '%curr% de %total%',
        tImageError: 'L\'image n\'a pas pu être chargée.',
        tAjaxError: 'Le contenu n\'a pas pu être chargé.'
      };
    } else if (WfmlOptions.lang == 'pt') {
      WfmlTexts = {
        tClose: 'Fechar',
        tLoading: 'Carregando...',
        tPrev: 'Anterior',
        tNext: 'Próxima',
        tCounter: '%curr% de %total%',
        tImageError: 'A imagem não pode ser carregada.',
        tAjaxError: 'Arquivo não encontrado.'
      };
    } else if (WfmlOptions.lang == 'ru') {
      WfmlTexts = {
        tClose: 'Закрыть',
        tLoading: 'Загрузка...',
        tPrev: 'Предыдущее изображение',
        tNext: 'Следующее изображение',
        tCounter: '%curr% из %total%',
        tImageError: 'Не удалось загрузить изображение.',
        tAjaxError: 'Не удалось загрузить содержимое страницы.'
      };
    }

    $.extend(true, $.magnificPopup.defaults, {
      tClose: WfmlTexts.tClose, // Alt text on close button
      tLoading: WfmlTexts.tLoading, // Text that is displayed during loading. Can contain %curr% and %total% keys
      gallery: {
        tPrev: WfmlTexts.tPrev, // Alt text on left arrow
        tNext: WfmlTexts.tNext, // Alt text on right arrow
        tCounter: WfmlTexts.tCounter // Markup for "1 of 7" counter
      },
      image: {
        tError: WfmlTexts.tImageError // Error message when image could not be loaded (plain text)
      },
      ajax: {
        tError: WfmlTexts.tAjaxError // Error message when ajax request failed (plain text)
      }
    });
  }

  var imageMarkup = '<div class="mfp-figure">' +
    '<div class="mfp-close"></div>' +
    '<div class="mfp-img"></div>' +
    '<div class="mfp-bottom-bar">' +
    '<div class="mfp-title"></div>' +
    '<div class="mfp-description"></div>' +
    '<div class="mfp-copyright"></div>' +
    '<div class="mfp-counter"></div>' +
    '</div>' +
    '</div>';

  var imgSelector = 'a[href*=".jpg"], a[href*=".jpeg"], a[href*=".png"], a[href*=".gif"]';

  // Links in visitor comments and reviews are never handled by the lightbox.
  var excludedContainers = '#comments, .comments-area, .comment-content, .comment-body, .wp-block-comments, .wp-block-comment-content, ' +
    '#reviews, .woocommerce-Reviews, .commentlist, .comment-list, .comment-text, li.comment, li.review';

  var imagePathPattern = /\.(jpe?g|png|gif)$/i;

  // Class for links inside galleries that must not be picked up by the delegate selector.
  var excludedClass = 'wfml-excluded';

  function generateRelImgSelector(rel) {
    return 'a[href*=".jpg"][rel=' + rel + '], a[href*=".jpeg"][rel=' + rel + '], a[href*=".png"][rel=' + rel + '], a[href*=".gif"][rel=' + rel + ']';
  }

  // Escape untrusted attachment metadata before it is injected into the DOM.
  // The lightbox title/description/copyright are written with jQuery .html()
  // (Magnific Popup renders titleSrc via .html() too), so the decoded value of
  // a data-* attribute must never be treated as markup.
  function escapeHtml(value) {
    if (value === undefined || value === null) {
      return '';
    }
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function parseUrl(url) {
    if (typeof window.URL === 'function') {
      try {
        return new window.URL(url, document.baseURI);
      } catch (e) {
        return null;
      }
    }
    var a = document.createElement('a');
    a.href = url;
    return a;
  }

  // True if the path of the URL (without query string and fragment) ends with a supported image extension.
  function hasImagePath(url) {
    if (typeof url !== 'string' || url === '') {
      return false;
    }
    var parsed = parseUrl(url);
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      return false;
    }
    return imagePathPattern.test(parsed.pathname);
  }

  function isEligibleLink(el) {
    var $el = $(el);
    if ($el.is('[rel~="ugc"]') || $el.closest(excludedContainers).length !== 0) {
      return false;
    }
    // Magnific Popup prefers data-mfp-src over href as image source.
    return hasImagePath($el.attr('data-mfp-src') || $el.attr('href'));
  }

  function eligibleFilter() {
    return isEligibleLink(this);
  }

  function popupOptions(galleryEnabled) {
    var options = {
      type: 'image',
      // Status texts and titles are escaped by this script, so they are
      // rendered the same way with every Magnific Popup version.
      allowHTMLInStatusIndicator: true,
      allowHTMLInTemplate: true,
      callbacks: {
        open: updateDescription,
        afterChange: updateDescription
      },
      image: {
        markup: imageMarkup,
        titleSrc: titleSrc,
        tError: escapeHtml(WfmlTexts.tImageError)
      },
      ajax: {
        tError: escapeHtml(WfmlTexts.tAjaxError)
      }
    };
    if (galleryEnabled) {
      options.gallery = {
        enabled: true
      };
    }
    return options;
  }

  function titleSrc(item) {
    var raw;
    if (item.el.find('img').attr('data-headline')) {
      raw = item.el.find('img').attr('data-headline');
    } else if (item.el.find('img').attr('data-image-title')) {
      raw = item.el.find('img').attr('data-image-title');
    } else if (item.el.attr('data-headline')) {
      raw = item.el.attr('data-headline');
    } else if (item.el.attr('data-image-title')) {
      raw = item.el.attr('data-image-title');
    } else {
      raw = item.el.find('img').attr('alt');
    }
    return escapeHtml(raw);
  }

  function descriptionSrc(item) {
    var raw;
    if (item.el.find('img').attr('data-description')) {
      raw = item.el.find('img').attr('data-description');
    } else if (item.el.find('img').attr('data-image-description')) {
      raw = item.el.find('img').attr('data-image-description');
    } else if (item.el.attr('data-description')) {
      raw = item.el.attr('data-description');
    }
    return escapeHtml(raw);
  }

  function updateDescription() {
    $('.mfp-description').html('');
    $('.mfp-description').html(descriptionSrc(this.currItem));
    $('.mfp-copyright').html(escapeHtml(this.currItem.el.find('img').attr('data-copyright')));
  }

  $(document).ready(function() {

    var galleryRelAttrs = {};

    // Single Image
    $(imgSelector).each(function() {

      //check that it's a real image link outside of comments
      if (!isEligibleLink(this)) {
        return;
      }

      //check that it's not disabled for this single image
      if($(this).attr('data-wfml') === 'disabled') {
        return;
      }

      //check for grouping by rel attribute and replace replace white spaces from rel
      if ($(this).attr('rel')) {
        if (!galleryRelAttrs[$(this).attr('rel').replace(/ /g, '_')]) {
          galleryRelAttrs[$(this).attr('rel').replace(/ /g, '_')] = generateRelImgSelector($(this).attr('rel').replace(/ /g, '_'));
        }
      }

      //check that it's not part of a gallery
      if ($(this).parents('.gallery, .tiled-gallery, .wp-block-gallery').length !== 0) {
        return; //it's part of a gallery
      }

      //check that it's not a link with download attribute
      if($(this).attr('download') === '') {
        return;
      }

      $(this).addClass('wfml-single'); //Add a class

      if ($('.woocommerce .product .images a')) { // Make sure not to add to woocommerce product images
        $('.woocommerce .product .images a').removeClass('wfml-single'); //remove a class
      }

      if (!$(this).hasClass('wfml-single')) {
        return;
      }

      $(this).magnificPopup(popupOptions(false));

    });

    $.each(galleryRelAttrs, function(rel, selector) {
      $(selector)
        .filter(eligibleFilter)
        .addClass('wfml-gallery-img')
        .magnificPopup(popupOptions(true));
    });


    // Gallery Images
    var galleryDelegate = $.map(imgSelector.split(','), function(part) {
      return $.trim(part) + ':not(.' + excludedClass + ')';
    }).join(', ');

    $('.gallery, .tiled-gallery, .wp-block-gallery').each(function() {
      if ($(this).closest(excludedContainers).length !== 0) {
        return;
      }
      $(this).find(imgSelector).not(eligibleFilter).addClass(excludedClass);
      $(this).magnificPopup($.extend(popupOptions(true), {
        delegate: galleryDelegate
      }));
    });
  });

})(jQuery);
