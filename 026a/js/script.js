function initApp() {
  const menuContainer = document.querySelector(".menu");
  const mainHeaderTitle = document.getElementById("mainHeaderTitle");
  const contentFrame = document.getElementById("contentFrame");
  const backToTopBtn = document.getElementById("backToTopBtn");

  // ================= 1. 左側選單手風琴與右側框架切換 =================
  if (menuContainer) {
    menuContainer.addEventListener("click", (e) => {
      const titleBtn = e.target.closest(".menu-title");
      if (titleBtn) {
        const currentSubmenu = titleBtn.nextElementSibling;
        const isAlreadyOpen = currentSubmenu.classList.contains("open");

        menuContainer.querySelectorAll(".menu-title").forEach((btn) => {
          btn.classList.remove("active");
          if (btn.nextElementSibling) {
            btn.nextElementSibling.classList.remove("open");
          }
        });

        if (!isAlreadyOpen) {
          titleBtn.classList.add("active");
          currentSubmenu.classList.add("open");
        }
        return;
      }

      const subItem = e.target.closest(".submenu-item");
      if (subItem) {
        e.preventDefault();

        menuContainer.querySelectorAll(".submenu-item").forEach((el) => {
          el.classList.remove("active");
        });
        subItem.classList.add("active");

        const newTitle = subItem.getAttribute("data-title");
        if (newTitle && mainHeaderTitle) {
          mainHeaderTitle.textContent = newTitle;
        }

        const targetUrl = subItem.getAttribute("href");
        if (targetUrl && targetUrl !== "#" && contentFrame) {
          contentFrame.src = targetUrl;
        }

        triggerScrollTop();
      }
    });
  }

  // ================= 2. 【優化 3】慢速節拍回到頂部動畫 (約 1.2 秒緩起緩停) =================
  function rhythmicScrollTo(targetElement, duration = 1200) {
    const isWindow = targetElement === window;
    const startY = isWindow
      ? (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0)
      : targetElement.scrollTop;

    if (startY <= 0) return;

    const startTime = performance.now();

    // 節拍緩動公式 (Ease-In-Out Cubic)：起步溫和 -> 中段滑順 -> 接近頂端輕緩減速
    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = easeInOutCubic(progress);
      const nextY = startY * (1 - easeProgress);

      if (isWindow) {
        window.scrollTo(0, nextY);
        document.documentElement.scrollTop = nextY;
        document.body.scrollTop = nextY;
      } else {
        targetElement.scrollTop = nextY;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  function scrollCurrentWindowToTop() {
    // 1. 慢速節拍捲動目前視窗
    rhythmicScrollTo(window, 1200);

    // 2. 若頁面內部有獨立捲軸的容器 (div / main / section / table)，一併慢速捲回頂部
    document.querySelectorAll("div, main, section, table").forEach((el) => {
      if (el.scrollTop > 0) {
        rhythmicScrollTo(el, 1200);
      }
    });
  }

  function triggerScrollTop() {
    scrollCurrentWindowToTop();

    if (contentFrame) {
      // 通知有引入 script.js 的子網頁執行慢速節拍回到頂部
      if (contentFrame.contentWindow) {
        contentFrame.contentWindow.postMessage({ action: "SCROLL_TO_TOP" }, "*");
      }

      // 相容未引入 script.js 的獨立舊網頁
      try {
        const rawSrc = contentFrame.getAttribute("src");
        if (rawSrc && rawSrc !== "#") {
          const baseSrc = rawSrc.split("#")[0];
          contentFrame.src = baseSrc + "#top";
          setTimeout(() => {
            contentFrame.src = baseSrc;
          }, 80);
        }
      } catch (err) {
        // 忽略例外
      }
    }
  }

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", (e) => {
      e.preventDefault();
      triggerScrollTop();
    });
  }

  window.addEventListener("message", (event) => {
    if (event.data && event.data.action === "SCROLL_TO_TOP") {
      scrollCurrentWindowToTop();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
