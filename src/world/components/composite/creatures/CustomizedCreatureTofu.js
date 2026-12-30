import { Tofu } from '../../Models';
import { createBoundingBox, createTofuPushingOBBBox } from '../../physics/collisionHelper';
import { TOFU_AIM_LAYER } from '../../utils/constants';

class CustomizedCreatureTofu extends Tofu {

    isCustomizedCreatureTofu = true;

    typeMapping;

    boundingBoxes = new Map();

    onDisposed = [];

    constructor(specs) {

        super(specs);

        const { typeMapping = {} } = specs;
        const { createDefaultBoundingObjects = true } = specs;

        this.typeMapping = typeMapping;
        
        if (!createDefaultBoundingObjects) {

            this.createBoundingBoxes();
            this.switchBoundingBox(this.typeMapping.idle.nick);

            this.createPushingBox();

        }

    }

    trackResources() {

        super.trackResources();

        for (const bb of this.boundingBoxes.values()) {

            const { boundingBox, boundingBoxWire } = bb;
            this.track(boundingBox);
            this.track(boundingBoxWire);

        }

    }

    get currentAction() {

        let action;

        if (this.isForward || this.isRotating) {

            action = this.typeMapping.walk.nick;

        } else if (this.attacking) {

            action = this.typeMapping.attack.nick;

        } else {

            action = this.typeMapping.idle.nick;

        }

        return action;

    }

    createPushingBox() {

        const { pushingBoxSize } = this.typeMapping;
        const pushingBoxSpecs = {
            height: pushingBoxSize.height, depth: pushingBoxSize.depth, show: false
        }

        const pushBox = createTofuPushingOBBBox(pushingBoxSpecs)
        this.group.add(pushBox);
        this.pushingOBBBoxMesh = pushBox;

    }

    createBoundingBoxes() {

        const { idleBoundingBoxSize, walkBoundingBoxSize, attackBoundingBoxSize } = this.typeMapping;
        const idleBBSpecs = {
            width: idleBoundingBoxSize.width, depth: idleBoundingBoxSize.depth, height: idleBoundingBoxSize.height,
            showBB: false, showBBW: false,
            name: `${this.typeMapping.name}_${this.typeMapping.idle.nick}`
        };
        const walkBBSpecs = {
            width: walkBoundingBoxSize.width, depth: walkBoundingBoxSize.depth, height: walkBoundingBoxSize.height,
            showBB: false, showBBW: false,
            name: `${this.typeMapping.name}_${this.typeMapping.walk.nick}`
        };
        const attackBBSpecs = {
            width: attackBoundingBoxSize.width, depth: attackBoundingBoxSize.depth, height: attackBoundingBoxSize.height,
            showBB: false, showBBW: false,
            name: `${this.typeMapping.name}_${this.typeMapping.attack.nick}`
        };

        this.boundingBoxes.clear();
        this.boundingBoxes.set(this.typeMapping.idle.nick, createBoundingBox(idleBBSpecs));
        this.boundingBoxes.set(this.typeMapping.walk.nick, createBoundingBox(walkBBSpecs));
        this.boundingBoxes.set(this.typeMapping.attack.nick, createBoundingBox(attackBBSpecs));

        this.setAllBoundingBoxLayers(true);

    }

    setAllBoundingBoxLayers(enable) {

        for (const bb of this.boundingBoxes.values()) {

            enable ? bb.boundingBox.layers.enable(TOFU_AIM_LAYER) : bb.boundingBox.layers.disable(TOFU_AIM_LAYER);            

        }

    }

    switchBoundingBox(action) {

        if (this.boundingBoxes.size === 0) return;

        const { boundingBox, boundingBoxWire } = this.boundingBoxes.get(action);

        this.group.remove(this.boundingBoxMesh, this.boundingBoxWireMesh);
        this.group.add(boundingBox, boundingBoxWire);
        this.boundingBoxMesh = boundingBox;
        this.boundingBoxWireMesh = boundingBoxWire;

    }

    showBB(show) {

        this._showBB = show;

        for (const bb of this.boundingBoxes.values()) {

            bb.boundingBox.visible = show;
            this.enablePickLayers(bb.boundingBox);

        }

    }

    showBBW(show) {

        this._showBBW = show;

        for (const bb of this.boundingBoxes.values()) {

            bb.boundingBoxWire.visible = show;

        }

    }

    doDisposedEvents() {

        for (let i = 0, il = this.onDisposed.length; i < il; i++) {

            const event = this.onDisposed[i];
            event(this);

        }

    }

    switchHelperComponents() {

        const action = this.currentAction;

        this.switchBoundingBox(action);

        // this is a must call !!!
        // due to this lost of obb update will call wrong obb from boundingBoxMesh of last state
        // must ensure the current boundingBoxMesh obb is up to date
        // otherwise it will have misplaced height when on obstacle tops and change state
        this.updateAccessories();

    }

    destroy() {

        this.doDisposedEvents();
        this.onDisposed.length = 0;
        super.destroy();

    }

}

export { CustomizedCreatureTofu };