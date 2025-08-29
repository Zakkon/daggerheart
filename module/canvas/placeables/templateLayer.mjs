export default class DhTemplateLayer extends foundry.canvas.layers.TemplateLayer {

    static handlePreset(event, active) {
        //console.log("handlePreset", event, active);
        const rangeMeasurementSettings = game.settings.get(
            CONFIG.DH.id,
            CONFIG.DH.SETTINGS.gameSettings.variantRules
        ).rangeMeasurement;
        const tmpFlag = game.user.flags?.preset;
        if (tmpFlag) {
            switch (tmpFlag) {
                case rangeMeasurementSettings.melee:
                    game.user.flags.preset = rangeMeasurementSettings.veryClose;
                    break;
            
                case rangeMeasurementSettings.veryClose:
                    game.user.flags.preset = rangeMeasurementSettings.close;
                    break;
            
                case rangeMeasurementSettings.close:
                    game.user.flags.preset = rangeMeasurementSettings.far;
                    break;
            
                case rangeMeasurementSettings.far:
                default:
                    game.user.flags.preset = undefined;
                    break;            
            }
        } else {
            game.user.flags.preset = rangeMeasurementSettings.melee;
        }
        console.log("preset is now: ", game.user.flags?.preset);
        const button = event.srcElement;
        button.ariaLabel = 'Preset Measurement Templates' + (game.user.flags?.preset ? '' : ': ' +  game.user.flags.preset);
    }

    static prepareSceneControls() {
        const sc = foundry.applications.ui.SceneControls;
        return {
            name: 'templates',
            order: 2,
            title: 'CONTROLS.GroupMeasure',
            icon: 'fa-solid fa-ruler-combined',
            visible: game.user.can('TEMPLATE_CREATE'),
            onChange: (event, active) => {
                if (active) canvas.templates.activate();
            },
            onToolChange: () => canvas.templates.setAllRenderFlags({ refreshState: true }),
            tools: {
                presets: {
                    name: 'presets',
                    order: 0,
                    title: 'Preset Measurement Templates', // LOCALISE
                    icon: 'fa-solid fa-shield', // Need icon
                    onChange: (event, active) => DhTemplateLayer.handlePreset(event, active),
                    button: true
                },
                circle: {
                    name: 'circle',
                    order: 1,
                    title: 'CONTROLS.MeasureCircle',
                    icon: 'fa-regular fa-circle',
                    toolclip: {
                        src: 'toolclips/tools/measure-circle.webm',
                        heading: 'CONTROLS.MeasureCircle',
                        items: sc.buildToolclipItems(['create', 'move', 'edit', 'hide', 'delete'])
                    }
                },
                cone: {
                    name: 'cone',
                    order: 2,
                    title: 'CONTROLS.MeasureCone',
                    icon: 'fa-solid fa-angle-left',
                    toolclip: {
                        src: 'toolclips/tools/measure-cone.webm',
                        heading: 'CONTROLS.MeasureCone',
                        items: sc.buildToolclipItems(['create', 'move', 'edit', 'hide', 'delete', 'rotate'])
                    }
                },
                inFront: {
                    name: 'inFront',
                    order: 3,
                    title: 'CONTROLS.inFront',
                    icon: 'fa-solid fa-eye',
                    toolclip: {
                        src: 'toolclips/tools/measure-cone.webm',
                        heading: 'CONTROLS.inFront',
                        items: sc.buildToolclipItems(['create', 'move', 'edit', 'hide', 'delete', 'rotate'])
                    }
                },
                rect: {
                    name: 'rect',
                    order: 4,
                    title: 'CONTROLS.MeasureRect',
                    icon: 'fa-regular fa-square',
                    toolclip: {
                        src: 'toolclips/tools/measure-rect.webm',
                        heading: 'CONTROLS.MeasureRect',
                        items: sc.buildToolclipItems(['create', 'move', 'edit', 'hide', 'delete', 'rotate'])
                    }
                },
                ray: {
                    name: 'ray',
                    order: 5,
                    title: 'CONTROLS.MeasureRay',
                    icon: 'fa-solid fa-up-down',
                    toolclip: {
                        src: 'toolclips/tools/measure-ray.webm',
                        heading: 'CONTROLS.MeasureRay',
                        items: sc.buildToolclipItems(['create', 'move', 'edit', 'hide', 'delete', 'rotate'])
                    }
                },
                clear: {
                    name: 'clear',
                    order: 6,
                    title: 'CONTROLS.MeasureClear',
                    icon: 'fa-solid fa-trash',
                    visible: game.user.isGM,
                    onChange: () => canvas.templates.deleteAll(),
                    button: true
                }
            },
            activeTool: 'circle'
        };
    }

    #buildPreviewData(event, distance, x, y) {
        const defaults = CONFIG.MeasuredTemplate.defaults;
        const tool = game.activeTool === 'inFront' ? 'cone' : game.activeTool;
        console.log("game.activeTool", game.activeTool);
        console.log("tool", tool);
        const angle =
            game.activeTool === CONST.MEASURED_TEMPLATE_TYPES.CONE
                ? CONFIG.MeasuredTemplate.defaults.angle
                : game.activeTool === CONFIG.DH.GENERAL.templateTypes.INFRONT
                    ? '180'
                    : undefined;
        const width = 
            game.activeTool === CONST.MEASURED_TEMPLATE_TYPES.RAY 
                ? defaults.width * canvas.dimensions.distance 
                : undefined;
        const direction = 
            game.activeTool === CONST.MEASURED_TEMPLATE_TYPES.RECTANGLE
                    ? 45
                    : 0;
        const previewData = {
            user: game.user.id,
            t: tool,
            x: x,
            y: y,
            width: width,
            angle: angle,
            sort: Math.max(this.getMaxSort() + 1, 0),
            distance: distance,
            direction: direction,
            fillColor: game.user.color || '#FF0000',
            hidden: event.altKey
        };
        //console.log("previewData", previewData);

        return previewData;

    }

    _onClickLeft(event) {
        if (!(game.user.flags?.preset)) {
            super._onClickLeft(event);
            return;
        }

        const rangeMeasurementSettings = game.settings.get(
            CONFIG.DH.id,
            CONFIG.DH.SETTINGS.gameSettings.variantRules
        ).rangeMeasurement;

        if (!rangeMeasurementSettings.enabled) {
            return;
        }

        const interaction = event.interactionData;

        // Snap the origin to the grid
        if (!event.shiftKey) interaction.origin = this.getSnappedPoint(interaction.origin);

        const previewData = this.#buildPreviewData(event, game.user.flags.preset, interaction.origin.x, interaction.origin.y);
        const cls = foundry.utils.getDocumentClass('MeasuredTemplate');
        const doc = new cls(previewData, { parent: canvas.scene });

        // Create a preview MeasuredTemplate object
        const template = new this.constructor.placeableClass(doc);
        doc._object = template;
        interaction.preview = this.preview.addChild(template);
        template.draw();
        super._onDragLeftDrop(event);
    }

    _onDragLeftMove(event) {
        if (game.user.flags?.preset) {
            return;
        }
        super._onDragLeftMove(event);
    }

    _onDragLeftStart(event) {
        if (game.user.flags?.preset) {
            return;
        }

        const interaction = event.interactionData;

        // Snap the origin to the grid
        if (!event.shiftKey) interaction.origin = this.getSnappedPoint(interaction.origin);

        const previewData = this.#buildPreviewData(event, 1, interaction.origin.x, interaction.origin.y);
        const cls = foundry.utils.getDocumentClass('MeasuredTemplate');
        const doc = new cls(previewData, { parent: canvas.scene });

        // Create a preview MeasuredTemplate object
        const template = new this.constructor.placeableClass(doc);
        doc._object = template;
        interaction.preview = this.preview.addChild(template);
        template.draw();
    }
}
