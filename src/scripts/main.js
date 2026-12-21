$(document).ready(Core);
$(window).on('load', InitHeroSlider);
$(window).on('load', InitPromoSlider);

function Core()
{
    InitNumbersMotion();
    InitCategories();
    InitFeedTabs();
    InitOwlCarousel();
    InitHeaderMenu();
    InitHeaderScroll();
}

/* Шапка зафиксирована наверху на всю страницу, но наверху страницы она
   прозрачная (лежит на белой вуали hero, как в макете), а над категориями
   и промо ей нужен белый фон. Поэтому, когда сцена цифр прокручена, вешаем
   класс scrolled. Порог — низ сцены: пока она на экране, шапка всё равно
   закрыта ею, так что переключение не видно. */
function InitHeaderScroll()
{
    const header = document.querySelector('.header');
    const scene = document.querySelector('.numbers-scene');

    if (!header || !scene)
        return;

    let ticking = false;

    function update()
    {
        ticking = false;
        header.classList.toggle('scrolled', scene.getBoundingClientRect().bottom <= header.offsetHeight);
    }

    /* прокрутка считается в следующем кадре: обработчик срабатывает часто,
       а getBoundingClientRect заставляет браузер пересчитать раскладку */
    function onScroll()
    {
        if (ticking)
            return;

        ticking = true;
        window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    update();
}

/* Мобильное меню шапки: ниже 992 контакты, соцсети и поиск прячутся
   в полноэкранную панель, которая выезжает слева. Здесь только состояние:
   классы на панели, кнопке и body плюс высота шапки в --header-h (по ней
   панель начинается ровно под шапкой — её высота зависит от того, во сколько
   строк встало меню). Раскладку целиком задаёт response.scss, поэтому
   на десктопе этот код ничего не меняет. */
function InitHeaderMenu()
{
    const button = document.querySelector('.btn-menu');
    const panel = document.getElementById('header-panel');
    const header = document.querySelector('.header');

    if (!button || !panel)
        return;

    const desktop = window.matchMedia('(min-width: 993px)');

    /* Высота шапки меняется от ширины (меню может переноситься на вторую
       строку), поэтому меряем её при открытии и на ресайзе. */
    function syncHeaderHeight()
    {
        if (!header)
            return;

        document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
    }

    function toggle(open)
    {
        // до переключения классов: панель должна встать на место без прыжка
        if (open)
            syncHeaderHeight();

        panel.classList.toggle('is-open', open);
        button.classList.toggle('active', open);
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('menu-open', open);

        // и ещё раз после кадра: шапка уже fixed, ширина могла измениться
        if (open)
            requestAnimationFrame(syncHeaderHeight);
    }

    window.addEventListener('resize', syncHeaderHeight);

    /* Сразу и после загрузки: по этой переменной hero липнет под шапкой,
       поэтому она нужна ещё до первого открытия меню. После load — потому
       что шрифты к этому моменту точно применены и высота окончательная. */
    syncHeaderHeight();
    window.addEventListener('load', syncHeaderHeight);

    button.addEventListener('click', function () {
        toggle(!panel.classList.contains('is-open'));
    });

    /* Клик мимо панели закрывает её. Кнопка проверяется отдельно: её
       собственный клик тоже всплывает сюда, но обработчик выше уже
       переключил состояние. Ссылка внутри панели закрывает меню — иначе
       оно остаётся висеть поверх перехода. Поле поиска не закрывает. */
    document.addEventListener('click', function (event) {
        if (!panel.classList.contains('is-open'))
            return;

        const link = event.target.closest && event.target.closest('.header-panel a');

        if (link) {
            toggle(false);
            return;
        }

        if (panel.contains(event.target) || button.contains(event.target))
            return;

        toggle(false);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape')
            toggle(false);
    });

    /* На десктопе панель — обычная строка, но открытый класс ей там не нужен:
       иначе после ресайза останутся висеть бургер-крестик и aria-expanded. */
    desktop.addEventListener('change', function (event) {
        if (event.matches)
            toggle(false);
    });
}

/* Блок «Куб в цифрах» — скролл-сцена.
   `.numbers-scene` задаёт длину сцены (400vh), `.numbers` липнет к верху экрана.

   Схема пошаговая: сцена делится на отрезки — заголовок, затем четыре ромба.
   Скролл только переключает шаг, а сама анимация играет по времени и доигрывает
   до конца, даже если остановить колесо. Назад — шаги так же снимаются.

   Без GSAP блок остаётся статичным, но полностью видимым. */
function InitNumbersMotion()
{
    const scene = document.querySelector('.numbers-scene');

    if (!scene || typeof gsap === 'undefined')
        return;

    const head = document.querySelector('.numbers-head');
    const diamonds = gsap.utils.toArray('.numbers-diamond');

    if (!diamonds.length)
        return;

    const COUNT_TIME = 1.4;
    const SHOW_TIME = .7;
    const HIDE_TIME = .4;
    const RISE = 40;           // подъём при появлении — как у заголовка

    function makeCounter(el, plus, rise)
    {
        if (!el)
            return null;

        // в разметке лежит финальное значение — прячем его сразу,
        // иначе на появляющемся блоке мелькает готовое число
        el.style.opacity = '0';

        if (plus)
            plus.style.opacity = '0';

        return {
            el: el,
            plus: plus,
            rise: rise || 0,
            target: parseFloat(el.dataset.count),
            state: { v: 0 },
            tween: null
        };
    }

    const total = makeCounter(
        document.querySelector('.numbers-total-value'),
        document.querySelector('.numbers-total-plus'),
        0
    );

    /* Каждый шаг: элемент, его счётчик и начальное состояние */
    const items = [];

    if (head)
        items.push({ el: head, counter: total, isHead: true, from: { y: 40, scale: 1, rotation: 0 } });

    diamonds.forEach(function (el) {
        items.push({
            el: el,
            counter: makeCounter(el.querySelector('[data-count]')),
            // тот же вход, что у «100+»: лёгкий подъём и проявление
            from: { y: RISE, scale: 1, rotation: 0 }
        });
    });

    const TOTAL = items.length;
    let current = -1;

    function stopCounter(item)
    {
        const counter = item.counter;

        if (!counter)
            return;

        if (counter.tween) {
            counter.tween.kill();
            counter.tween = null;
        }

        if (counter.appear) {
            counter.appear.kill();
            counter.appear = null;
        }

        counter.state.v = 0;
        counter.el.textContent = '0';
        counter.el.style.opacity = '0';

        if (counter.plus)
            counter.plus.style.opacity = '0';
    }

    function startCounter(item)
    {
        const counter = item.counter;

        if (!counter || counter.tween)
            return;

        counter.state.v = 0;
        counter.el.textContent = '0';

        if (counter.plus)
            counter.plus.style.opacity = '';

        // цифра появляется так же, как блок: подъём и проявление
        counter.appear = gsap.fromTo(counter.el,
            { y: RISE, opacity: 0 },
            { y: 0, opacity: 1, duration: .5, ease: 'power2.out' });

        counter.tween = gsap.to(counter.state, {
            v: counter.target,
            duration: COUNT_TIME,
            ease: 'power2.out',
            onUpdate: function () {
                counter.el.textContent = Math.round(counter.state.v);
            }
        });
    }

    function hide(item)
    {
        gsap.to(item.el, {
            opacity: 0,
            y: item.from.y,
            scale: item.from.scale,
            rotation: item.from.rotation,
            duration: HIDE_TIME,
            ease: 'power2.in',
            overwrite: true,
            onComplete: function () {
                stopCounter(item);
            }
        });
    }

    function show(item)
    {
        stopCounter(item);

        gsap.to(item.el, {
            opacity: 1,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: SHOW_TIME,
            ease: 'power3.out',
            overwrite: true,
            onComplete: function () {
                if (!item.isHead)
                    startCounter(item);
            }
        });

        // «100+» появляется вместе с заголовком, а не после него
        if (item.isHead)
            startCounter(item);
    }

    /* Прогресс сцены: -1, пока блок ещё не встал на экран */
    function progress()
    {
        const rect = scene.getBoundingClientRect();

        if (rect.top > 1)
            return -1;

        const distance = rect.height - window.innerHeight;

        if (distance <= 0)
            return 1;

        return Math.min(1, Math.max(0, -rect.top / distance));
    }

    function render()
    {
        const p = progress();
        const index = p < 0 ? -1 : Math.min(TOTAL - 1, Math.floor(p * TOTAL));

        if (index === current)
            return;

        if (index > current) {
            for (let i = current + 1; i <= index; i++)
                show(items[i]);
        }
        else {
            for (let i = current; i > index; i--)
                hide(items[i]);
        }

        current = index;
    }

    /* Начальное состояние — всё скрыто */
    items.forEach(function (item) {
        gsap.set(item.el, item.from);
        gsap.set(item.el, { opacity: 0 });
        stopCounter(item);
    });

    window.addEventListener('scroll', render, { passive: true });
    window.addEventListener('resize', render);
    render();
}

/* Категории: при наведении строка становится активной, а картинка справа
   меняется на свою. Пока у всех категорий один файл-заглушка — админ
   заменит картинки, а путь пропишется в data-image. */
function InitCategories()
{
    const items = document.querySelectorAll('.categories-item');
    const layers = document.querySelectorAll('.categories-image');

    if (!items.length || !layers.length)
        return;

    /* Связка по data-category: строке и картинке с одинаковым значением
       достаётся класс активности. Порядок в разметке не важен, поэтому
       списки можно выводить из админки как угодно. */
    function activate(category)
    {
        if (!category)
            return;

        items.forEach(function (item) {
            item.classList.toggle('is-active', item.dataset.category === category);
        });

        layers.forEach(function (layer) {
            layer.classList.toggle('is-visible', layer.dataset.category === category);
        });
    }

    items.forEach(function (item) {
        item.addEventListener('mouseenter', function () {
            activate(item.dataset.category);
        });
    });

    // выбор остаётся на последней наведённой категории
}

/* «Акции и новости»: табы фильтруют карточки ленты по data-category.
   Категория задаётся в разметке, поэтому порядок карточек может быть любым.
   Соцсети не фильтруются — это отдельный блок, а не карточка ленты. */
function InitFeedTabs()
{
    const tabs = document.querySelectorAll('.feed-tab');
    const items = document.querySelectorAll('.feed-item');

    if (!tabs.length || !items.length)
        return;

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            const filter = tab.dataset.feedFilter;

            tabs.forEach(function (item) {
                const active = item === tab;

                item.classList.toggle('is-active', active);
                item.setAttribute('aria-pressed', active ? 'true' : 'false');
            });

            items.forEach(function (item) {
                item.hidden = filter !== 'all' && item.dataset.category !== filter;
            });
        });
    });
}

/* Слайдер hero инициализируется после load, а не по DOMContentLoaded:
   OwlCarousel запоминает ширину элементов при старте, и если шрифты или
   скроллбар ещё не устоялись, слайды остаются уже ширины страницы.
   Стрелки лежат вне карусели, поэтому управляем ими вручную. */
function InitHeroSlider()
{
    const $slider = $('.hero-slider');

    if (!$slider.length)
        return;

    const slidesCount = $slider.children().length;

    $slider.owlCarousel({
        items: 1,
        loop: slidesCount > 1,
        dots: true,
        nav: false,
        autoplay: slidesCount > 1,
        autoplayTimeout: 7000,
        autoplaySpeed: 700,
        smartSpeed: 700,
        autoplayHoverPause: true
    });

    $('.hero-arrow-prev').on('click', function () {
        $slider.trigger('prev.owl.carousel');
    });

    $('.hero-arrow-next').on('click', function () {
        $slider.trigger('next.owl.carousel');
    });

}

/* Промо «Двойная выгода» — карусель без стрелок, листается точками.
   Шаг автопрокрутки больше, чем у hero: слайд несёт много текста. */
function InitPromoSlider()
{
    const $slider = $('.promo-slider');

    if (!$slider.length)
        return;

    const slidesCount = $slider.children().length;

    $slider.owlCarousel({
        items: 1,
        loop: slidesCount > 1,
        dots: true,
        nav: false,
        autoplay: slidesCount > 1,
        autoplayTimeout: 7000,
        autoplaySpeed: 700,
        smartSpeed: 700,
        autoplayHoverPause: true
    });
}
function InitOwlCarousel()
{
    $('.owl-carousel:not(.hero-slider):not(.promo-slider)').owlCarousel({
        items: 1,
        autoHeight: true,
        loop: true,
        autoplay: true,
        autoplayTimeout: 3000,
        autoplaySpeed: 1000
    })
}
