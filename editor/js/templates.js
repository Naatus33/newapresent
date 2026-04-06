const Templates = (() => {
    const BRAND = 'var(--brand-primary)';
    const FONT_TITLE = "'Montserrat', sans-serif";
    const FONT_BODY = "'Open Sans', sans-serif";

    function getBrandCssVarsBlock() {
        const hex = typeof Preferences !== 'undefined' ? Preferences.get().brandPrimary : '#C8102E';
        return EditorUtils.getCssVarsStringForTemplates(hex);
    }

    function wrap(bodyContent, title) {
        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta content="width=1280, height=720" name="viewport"/>
<title>${title || 'Novo Slide'}</title>
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Open+Sans:wght@400;600&display=swap" rel="stylesheet"/>
<style id="editor-brand-vars" data-editor-brand="1">
    ${getBrandCssVarsBlock()}
    body {
        margin: 0; padding: 0;
        width: 1280px; height: 720px;
        overflow: hidden;
        background-color: #FFFFFF;
        font-family: ${FONT_BODY};
    }
    .slide-container {
        width: 1280px; height: 720px;
        position: relative;
        background-color: #FFFFFF;
        overflow: hidden;
    }
</style>
</head>
<body>
<div class="slide-container">
${bodyContent}
</div>
</body>
</html>`;
    }

    const templates = [
        {
            id: 'blank',
            name: 'Em Branco',
            desc: 'Slide vazio com cabeçalho e rodapé',
            icon: 'fas fa-file',
            build: () => wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Novo Slide')
        },
        {
            id: 'title',
            name: 'Título',
            desc: 'Título centralizado com subtítulo',
            icon: 'fas fa-heading',
            build: () => wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:240px;left:140px;width:1000px;height:120px;text-align:center;">
    <h1 style="margin:0;font-family:${FONT_TITLE};font-weight:800;font-size:48px;color:#000;text-transform:uppercase;">TÍTULO DO SLIDE</h1>
</div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:380px;left:240px;width:800px;height:60px;text-align:center;">
    <p style="margin:0;font-family:${FONT_BODY};font-size:20px;color:#555;">Subtítulo descritivo do conteúdo</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:360px;left:540px;width:200px;height:3px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Título')
        },
        {
            id: 'content',
            name: 'Conteúdo',
            desc: 'Cabeçalho com área de conteúdo',
            icon: 'fas fa-align-left',
            build: () => wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:40px;left:60px;width:900px;height:70px;">
    <h1 style="margin:0;font-family:${FONT_TITLE};font-weight:800;font-size:36px;color:#000;text-transform:uppercase;">TÍTULO DA SEÇÃO</h1>
    <p style="margin:4px 0 0;font-family:${FONT_BODY};font-size:16px;color:#555;">Descrição breve do conteúdo</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:115px;left:60px;width:1160px;height:1px;background-color:#E0E0E0;"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:140px;left:60px;width:1160px;height:500px;">
    <p style="margin:0;font-family:${FONT_BODY};font-size:18px;color:#333;line-height:1.6;">Insira o conteúdo aqui...</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Conteúdo')
        },
        {
            id: 'two-columns',
            name: 'Duas Colunas',
            desc: 'Layout dividido esquerda e direita',
            icon: 'fas fa-columns',
            build: () => wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:40px;left:60px;width:1160px;height:60px;text-align:center;">
    <h1 style="margin:0;font-family:${FONT_TITLE};font-weight:800;font-size:36px;color:#000;text-transform:uppercase;">TÍTULO</h1>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:105px;left:60px;width:1160px;height:1px;background-color:#E0E0E0;"></div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:130px;left:60px;width:550px;height:510px;background-color:#F9FAFB;border-radius:12px;"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:150px;left:90px;width:490px;height:470px;">
    <h2 style="margin:0 0 12px;font-family:${FONT_TITLE};font-weight:700;font-size:24px;color:#000;">Coluna Esquerda</h2>
    <p style="margin:0;font-family:${FONT_BODY};font-size:16px;color:#555;line-height:1.6;">Conteúdo da coluna esquerda...</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:130px;left:670px;width:550px;height:510px;background-color:#F9FAFB;border-radius:12px;"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:150px;left:700px;width:490px;height:470px;">
    <h2 style="margin:0 0 12px;font-family:${FONT_TITLE};font-weight:700;font-size:24px;color:#000;">Coluna Direita</h2>
    <p style="margin:0;font-family:${FONT_BODY};font-size:16px;color:#555;line-height:1.6;">Conteúdo da coluna direita...</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Duas Colunas')
        },
        {
            id: 'cards',
            name: 'Cards',
            desc: 'Grade de cards com ícones',
            icon: 'fas fa-th-large',
            build: () => {
                let cards = '';
                const items = [
                    { icon: 'fas fa-star', label: 'Item 1' },
                    { icon: 'fas fa-heart', label: 'Item 2' },
                    { icon: 'fas fa-bolt', label: 'Item 3' },
                    { icon: 'fas fa-gem', label: 'Item 4' },
                ];
                items.forEach((item, i) => {
                    const col = i % 4;
                    const left = 60 + col * 295;
                    const top = 140;
                    cards += `
<div data-object="true" data-object-type="shape" style="position:absolute;top:${top}px;left:${left}px;width:270px;height:200px;background-color:#F9FAFB;border-radius:12px;border-bottom:3px solid ${BRAND};"></div>
<div data-object="true" data-object-type="icon" style="position:absolute;top:${top + 20}px;left:${left + 105}px;width:60px;height:60px;display:flex;justify-content:center;align-items:center;">
    <i class="${item.icon}" style="font-size:32px;color:#333;"></i>
</div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:${top + 95}px;left:${left + 10}px;width:250px;height:80px;text-align:center;">
    <p style="margin:0;font-family:${FONT_TITLE};font-weight:700;font-size:16px;color:#000;text-transform:uppercase;">${item.label}</p>
    <p style="margin:6px 0 0;font-family:${FONT_BODY};font-size:13px;color:#555;">Descrição do item</p>
</div>`;
                });
                return wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:40px;left:60px;width:900px;height:70px;">
    <h1 style="margin:0;font-family:${FONT_TITLE};font-weight:800;font-size:36px;color:#000;text-transform:uppercase;">TÍTULO DOS CARDS</h1>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:110px;left:60px;width:1160px;height:1px;background-color:#E0E0E0;"></div>
${cards}
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Cards');
            }
        },
        {
            id: 'image-focus',
            name: 'Imagem',
            desc: 'Imagem em destaque com texto',
            icon: 'fas fa-image',
            build: () => wrap(`
<div data-object="true" data-object-type="shape" style="position:absolute;top:0;left:0;width:1280px;height:8px;background-color:${BRAND};"></div>
<div data-object="true" data-object-type="shape" style="position:absolute;top:30px;left:60px;width:580px;height:640px;background-color:#F0F0F0;border-radius:12px;display:flex;align-items:center;justify-content:center;">
</div>
<div data-object="true" data-object-type="icon" style="position:absolute;top:300px;left:290px;width:80px;height:80px;display:flex;align-items:center;justify-content:center;">
    <i class="fas fa-image" style="font-size:48px;color:#ccc;"></i>
</div>
<div data-object="true" data-object-type="textbox" style="position:absolute;top:100px;left:700px;width:520px;height:500px;">
    <h2 style="margin:0 0 16px;font-family:${FONT_TITLE};font-weight:800;font-size:32px;color:#000;text-transform:uppercase;">Título</h2>
    <p style="margin:0;font-family:${FONT_BODY};font-size:18px;color:#555;line-height:1.6;">Texto descritivo ao lado da imagem. Clique duas vezes para editar este conteúdo.</p>
</div>
<div data-object="true" data-object-type="shape" style="position:absolute;bottom:0;left:0;width:1280px;height:8px;background-color:#000;"></div>
`, 'Imagem')
        }
    ];

    function getAll() {
        return templates;
    }

    function build(id) {
        const t = templates.find(t => t.id === id);
        return t ? t.build() : null;
    }

    function injectCssVars(html) {
        if (html.includes('--brand-primary')) {
            if (!html.includes(':root')) {
                const style = `<style id="editor-brand-vars" data-editor-brand="1">${getBrandCssVarsBlock()}</style>`;
                html = html.replace('</head>', style + '</head>');
            }
        }
        return html;
    }

    return { getAll, build, injectCssVars, getBrandCssVarsBlock };
})();
