import { ObstacleBase } from '../ObstacleBase';
import { GLTFModel, GeometryDesc, MeshDesc } from '../../../Models';
import { BOX_GEOMETRY } from '../../../utils/constants';

const GLTF_SRC = 'in_room/seats/painted_wooden_chair_02_1k/painted_wooden_chair_02_1k.gltf';

class PaintedWoodenBlueChair extends ObstacleBase {

    _width = .637;
    _height = 1.275;
    _depth = .666;
    _bottomWidth = .572;
    _bottomHeight = .589;
    _bottomDepth = .576;
    _bottomPosZ = .04;
    _backHeight = .691;
    _backDepth = .154;
    _backPosZ = - .29 + this._bottomPosZ;

    gltf;

    constructor(specs) {

        super(specs);

        const { name, scale = [1, 1, 1] } = specs;
        const { src = GLTF_SRC, receiveShadow = true, castShadow = true } = specs;

        this._scale = new Array(...scale);

        // basic gltf model
        const gltfSpecs = { name: `${name}_gltf_model`, src, receiveShadow, castShadow };

        // gltf model
        this.gltf = new GLTFModel(gltfSpecs);

        this.update(false);

        this.group.add(
            this.gltf.group
        );

    }

    async init() {

        await this.gltf.init();

        this.setPickLayers();

    }

    update() {

        // update gltf scale
        this.gltf.setScale(this.scale);

    }

    addRapierInstances(needClear = true) {

        if (needClear) this.clearRapierInstances();

        const width = this._width * this.scale[0];
        const height = this._height * this.scale[1];
        const bottomWidth = this._bottomWidth * this.scale[0];
        const bottomHeight = this._bottomHeight * this.scale[1];
        const bottomDepth = this._bottomDepth * this.scale[2];
        const bottomPosY = (bottomHeight - height) * .5;
        const bottomPosZ = this._bottomPosZ * this.scale[2];
        const backHeight = this._backHeight * this.scale[1];
        const backDepth = this._backDepth * this.scale[2];
        const backPosY = (height - backHeight) * .5;
        const backPosZ = this._backPosZ * this.scale[2];
        const { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;

        const bottomBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width: bottomWidth, height: bottomHeight, depth: bottomDepth });
        const bottomBoxMesh = new MeshDesc(bottomBoxGeo);
        bottomBoxMesh.name = `${this.name}_bottomBox_mesh_desc`;
        bottomBoxMesh.position.set(0, bottomPosY, bottomPosZ);
        bottomBoxMesh.userData.physics = { mass: mass * 4 / 5, restitution, friction };

        const backBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width, height: backHeight, depth: backDepth });
        const backBoxMesh = new MeshDesc(backBoxGeo);
        backBoxMesh.name = `${this.name}_backBox_mesh_desc`;
        backBoxMesh.position.set(0, backPosY, backPosZ);
        backBoxMesh.userData.physics = { mass: mass / 5, restitution, friction };

        this.rapierInstances.push(bottomBoxMesh, backBoxMesh);

    }

}

export { PaintedWoodenBlueChair };