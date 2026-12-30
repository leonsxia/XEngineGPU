import { ObstacleBase } from '../ObstacleBase';
import { GLTFModel, GeometryDesc, MeshDesc } from '../../../Models';
import { BOX_GEOMETRY } from '../../../utils/constants';

const GLTF_SRC = 'in_room/seats/sofa_03_1k/sofa_03_1k.gltf';

class Sofa03 extends ObstacleBase {

    _width = 2.735;
    _height = 1.115;
    _depth = .916;
    _bottomWidth = 1.865;
    _bottomHeight = .573;
    _sideHeight = .857;
    _backDepth = .484;

    _bottomDepth = this._depth - this._backDepth;
    _sideWidth = (this._width - this._bottomWidth) * .5;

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

        const height = this._height * this.scale[1];
        const depth = this._depth * this.scale[2];
        const bottomWidth = this._bottomWidth * this.scale[0];
        const bottomHeight = this._bottomHeight * this.scale[1];
        const sideHeight = this._sideHeight * this.scale[1];
        const backDepth = this._backDepth * this.scale[2];

        const bottomDepth = this._bottomDepth * this.scale[2];
        const sideWidth = this._sideWidth * this.scale[0];

        const sideX = (bottomWidth + sideWidth) * .5;
        const sideY = (sideHeight - height) * .5;
        const bottomY = (bottomHeight - height) * .5;
        const bottomZ = (depth - bottomDepth) * .5;
        const backZ = (backDepth - depth) * .5;

        const { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;

        const backBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width: bottomWidth, height, depth: backDepth });
        const backBoxMesh = new MeshDesc(backBoxGeo);
        backBoxMesh.name = `${this.name}_backBox_mesh_desc`;
        backBoxMesh.position.set(0, 0, backZ);
        backBoxMesh.userData.physics = { mass: mass / 4, restitution, friction };

        const bottomBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width: bottomWidth, height: bottomHeight, depth: bottomDepth });
        const bottomBoxMesh = new MeshDesc(bottomBoxGeo);
        bottomBoxMesh.name = `${this.name}_bottomBox_mesh_desc`;
        bottomBoxMesh.position.set(0, bottomY, bottomZ);
        bottomBoxMesh.userData.physics = { mass: mass / 2, restitution, friction };

        const sideBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width: sideWidth, height: sideHeight, depth });
        const sideLeftBoxMesh = new MeshDesc(sideBoxGeo);
        sideLeftBoxMesh.name = `${this.name}_sideLeftBox_mesh_desc`;
        sideLeftBoxMesh.position.set(sideX, sideY, 0);
        sideLeftBoxMesh.userData.physics = { mass: mass / 8, restitution, friction };

        const sideRightBoxMesh = new MeshDesc(sideBoxGeo);
        sideRightBoxMesh.name = `${this.name}_sideRightBox_mesh_desc`;
        sideRightBoxMesh.position.set(- sideX, sideY, 0);
        sideRightBoxMesh.userData.physics = { mass: mass / 8, restitution, friction };

        this.rapierInstances.push(backBoxMesh, bottomBoxMesh, sideLeftBoxMesh, sideRightBoxMesh);

    }

}

export { Sofa03 };