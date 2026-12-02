import { Suspense, useEffect, useMemo, useRef, useState, createContext, useContext } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, OrbitControls, Instances, Instance } from '@react-three/drei';
import * as THREE from 'three';
import { halls, hallPosition, boothPosition, canWalk } from '../../shared/data.js';
export type PublicProfile = {name:string;description:string;category:string;email:string;phone:string;city:string;state:string;country:string;website:string;logo:string;banner:string;whatsapp?:string;address?:string;linkedin?:string;instagram?:string;youtube?:string;video?:string;visitingCard?:string;brochure?:string;products:{name:string;description:string;image?:string|null}[]};
export type Booth = {boothId:string;hallId:string;zone:number;slotNumber:number;status:string;companyId?:string|null;publicProfile?:PublicProfile|null};
export type Motion = { forward: number; side: number; lookX: number; lookY: number };
const ResourceContext=createContext<{geometry:THREE.BoxGeometry;materials:Map<string,THREE.MeshStandardMaterial>}|null>(null);
function Resources({children}:{children:React.ReactNode}) {const value=useMemo(()=>({geometry:new THREE.BoxGeometry(1,1,1),materials:new Map<string,THREE.MeshStandardMaterial>()}),[]);useEffect(()=>()=>{value.geometry.dispose();value.materials.forEach(m=>m.dispose());},[value]);return <ResourceContext.Provider value={value}>{children}</ResourceContext.Provider>;}
function Box({at,size,color,...props}:{at:[number,number,number];size:[number,number,number];color:string;[key:string]:unknown}){const resources=useContext(ResourceContext)!;let material=resources.materials.get(color);if(!material){material=new THREE.MeshStandardMaterial({color});resources.materials.set(color,material);}return <mesh position={at} scale={size} geometry={resources.geometry} material={material} dispose={null} {...props}/>;}
function Diagnostics({onMeasure}:{onMeasure:(text:string)=>void}){const {gl}=useThree();const count=useRef({frames:0,time:0});useFrame((_,dt)=>{count.current.frames++;count.current.time+=dt;if(count.current.time>=2){onMeasure(`${(count.current.frames/count.current.time).toFixed(1)} FPS · ${gl.info.render.calls} calls · ${gl.info.memory.geometries} geometries · ${gl.info.memory.textures} textures`);count.current={frames:0,time:0};}});return null;}
function Ready({onReady}:{onReady:()=>void}){useEffect(onReady,[]);return null;}
function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function useBoothSharedTextures() {
    return useMemo(() => {
        // 1. Video Player Screen Texture
        const vCanvas = document.createElement('canvas');
        vCanvas.width = 512; vCanvas.height = 320;
        const vCtx = vCanvas.getContext('2d')!;
        const vGrad = vCtx.createLinearGradient(0, 0, 512, 320);
        vGrad.addColorStop(0, '#0f172a');
        vGrad.addColorStop(1, '#1e3a5f');
        vCtx.fillStyle = vGrad;
        vCtx.fillRect(0, 0, 512, 320);
        // Subtle horizon/stage glow
        vCtx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        vCtx.beginPath();
        vCtx.arc(256, 150, 95, 0, Math.PI * 2);
        vCtx.fill();
        // Play button circle
        vCtx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        vCtx.strokeStyle = '#e0f2fe';
        vCtx.lineWidth = 4;
        vCtx.beginPath();
        vCtx.arc(256, 145, 42, 0, Math.PI * 2);
        vCtx.fill();
        vCtx.stroke();
        // Play triangle
        vCtx.fillStyle = '#ffffff';
        vCtx.beginPath();
        vCtx.moveTo(244, 127);
        vCtx.lineTo(276, 145);
        vCtx.lineTo(244, 163);
        vCtx.closePath();
        vCtx.fill();
        // Video player bar
        vCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        vCtx.fillRect(0, 276, 512, 44);
        vCtx.fillStyle = '#334155';
        vCtx.fillRect(54, 295, 390, 6);
        vCtx.fillStyle = '#22d3ee';
        vCtx.fillRect(54, 295, 165, 6);
        vCtx.fillStyle = '#ffffff';
        vCtx.beginPath();
        vCtx.arc(219, 298, 7, 0, Math.PI * 2);
        vCtx.fill();
        vCtx.font = '600 16px Arial, sans-serif';
        vCtx.fillStyle = '#cbd5e1';
        vCtx.fillText('DEMO VIDEO', 20, 32);
        const videoTex = new THREE.CanvasTexture(vCanvas);
        videoTex.colorSpace = THREE.SRGBColorSpace;

        // 2. Default Photo Showcase Texture (when no banner uploaded)
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 512; pCanvas.height = 300;
        const pCtx = pCanvas.getContext('2d')!;
        const pGrad = pCtx.createLinearGradient(0, 0, 512, 300);
        pGrad.addColorStop(0, '#dbeafe');
        pGrad.addColorStop(1, '#f1f5f9');
        pCtx.fillStyle = pGrad;
        pCtx.fillRect(0, 0, 512, 300);
        pCtx.fillStyle = '#0f2544';
        pCtx.fillRect(42, 185, 428, 12);
        pCtx.fillStyle = '#94a3b8';
        drawRoundedRect(pCtx, 85, 95, 85, 90, 18);
        pCtx.fill();
        pCtx.fillStyle = '#38bdf8';
        pCtx.fillRect(85, 165, 85, 4);
        pCtx.fillStyle = '#1e293b';
        drawRoundedRect(pCtx, 210, 120, 64, 65, 12);
        pCtx.fill();
        pCtx.fillStyle = '#0f172a';
        drawRoundedRect(pCtx, 320, 55, 84, 130, 12);
        pCtx.fill();
        pCtx.fillStyle = '#38bdf8';
        drawRoundedRect(pCtx, 328, 65, 68, 110, 8);
        pCtx.fill();
        pCtx.fillStyle = '#0f2544';
        pCtx.font = '700 18px Arial, sans-serif';
        pCtx.fillText('PRODUCT SHOWCASE', 42, 240);
        const photoTex = new THREE.CanvasTexture(pCanvas);
        photoTex.colorSpace = THREE.SRGBColorSpace;

        // 3. Visiting Card QR Stand Texture
        const cCanvas = document.createElement('canvas');
        cCanvas.width = 256; cCanvas.height = 512;
        const cCtx = cCanvas.getContext('2d')!;
        cCtx.fillStyle = '#f8fafc';
        cCtx.fillRect(0, 0, 256, 512);
        cCtx.fillStyle = '#38bdf8';
        cCtx.beginPath();
        cCtx.moveTo(0, 420);
        cCtx.quadraticCurveTo(128, 370, 256, 430);
        cCtx.lineTo(256, 512);
        cCtx.lineTo(0, 512);
        cCtx.closePath();
        cCtx.fill();
        cCtx.fillStyle = '#0f2544';
        cCtx.font = '700 24px Arial, sans-serif';
        cCtx.textAlign = 'center';
        cCtx.fillText('Visiting Card', 128, 62);
        // QR-style pattern
        cCtx.fillStyle = '#ffffff';
        cCtx.strokeStyle = '#38bdf8';
        cCtx.lineWidth = 3;
        drawRoundedRect(cCtx, 48, 105, 160, 160, 10);
        cCtx.fill();
        cCtx.stroke();
        cCtx.fillStyle = '#0f172a';
        for (let r = 0; r < 7; r++) {
            for (let col = 0; col < 7; col++) {
                const isCorner = (r < 2 && col < 2) || (r < 2 && col > 4) || (r > 4 && col < 2);
                if (isCorner || (r + col * 3) % 2 === 0) {
                    cCtx.fillRect(66 + col * 18, 123 + r * 18, 13, 13);
                }
            }
        }
        cCtx.fillStyle = '#475569';
        cCtx.font = '500 15px Arial, sans-serif';
        cCtx.fillText('Scan or click booth', 128, 305);
        const cardTex = new THREE.CanvasTexture(cCanvas);
        cardTex.colorSpace = THREE.SRGBColorSpace;

        // 4. Default About Us Texture
        const aCanvas = document.createElement('canvas');
        aCanvas.width = 320; aCanvas.height = 360;
        const aCtx = aCanvas.getContext('2d')!;
        aCtx.fillStyle = '#f8fafc';
        aCtx.fillRect(0, 0, 320, 360);
        aCtx.fillStyle = '#bae6fd';
        aCtx.beginPath();
        aCtx.moveTo(0, 290);
        aCtx.quadraticCurveTo(160, 250, 320, 300);
        aCtx.lineTo(320, 360);
        aCtx.lineTo(0, 360);
        aCtx.closePath();
        aCtx.fill();
        aCtx.fillStyle = '#0f2544';
        aCtx.font = '700 28px Arial, sans-serif';
        aCtx.fillText('ABOUT US', 26, 56);
        aCtx.fillStyle = '#94a3b8';
        for (let i = 0; i < 4; i++) {
            drawRoundedRect(aCtx, 26, 95 + i * 32, i === 3 ? 190 : 260, 12, 6);
            aCtx.fill();
        }
        const aboutTex = new THREE.CanvasTexture(aCanvas);
        aboutTex.colorSpace = THREE.SRGBColorSpace;

        return { videoTex, photoTex, cardTex, aboutTex };
    }, []);
}

function CompanyFascia({ name, boothId }: { name: string; boothId: string }) {
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 96;
        const ctx = canvas.getContext('2d')!;
        ctx.clearRect(0, 0, 640, 96);
        // Company name on left/center
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 34px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        let label = name.toUpperCase();
        while (ctx.measureText(label).width > 390 && label.length > 2) label = label.slice(0, -2);
        if (label !== name.toUpperCase()) label += '…';
        ctx.fillText(label, 34, 48);
        // Booth ID badge on right
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, 456, 22, 158, 52, 10);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '600 22px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(boothId, 535, 48);
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    }, [name, boothId]);
    useEffect(() => () => texture.dispose(), [texture]);
    return <mesh position={[0, 3.35, 2.11]}><planeGeometry args={[3.95, .62]} /><meshBasicMaterial map={texture} transparent toneMapped={false} /></mesh>;
}

function AboutUsCard({ description, fallbackTex }: { description?: string; fallbackTex: THREE.CanvasTexture }) {
    const texture = useMemo(() => {
        if (!description) return null;
        const canvas = document.createElement('canvas');
        canvas.width = 320; canvas.height = 360;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 320, 360);
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(0, 290);
        ctx.quadraticCurveTo(160, 250, 320, 300);
        ctx.lineTo(320, 360);
        ctx.lineTo(0, 360);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f2544';
        ctx.font = '700 28px Arial, sans-serif';
        ctx.fillText('ABOUT US', 24, 52);
        ctx.fillStyle = '#334155';
        ctx.font = '400 17px Arial, sans-serif';
        const words = description.split(/\s+/);
        let line = '';
        let y = 92;
        for (const w of words) {
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > 270) {
                ctx.fillText(line, 24, y);
                line = w;
                y += 26;
                if (y > 265) break;
            } else {
                line = test;
            }
        }
        if (line && y <= 265) ctx.fillText(line, 24, y);
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    }, [description]);
    useEffect(() => () => texture?.dispose(), [texture]);
    return <mesh position={[1.45, 1.92, -1.72]}><planeGeometry args={[0.82, 0.94]} /><meshBasicMaterial map={texture ?? fallbackTex} toneMapped={false} /></mesh>;
}

function BoothStructures({booths,onBooth}:{booths:Booth[];onBooth:(b:Booth)=>void}){
    const structures:[number[],number[],string][]=[
        [[0,1.8,-1.85],[4,3.4,.18],'#f4f7fb'],       // Crisp white back wall
        [[-1.92,1.8,0],[.14,3.4,4],'#eef3f8'],      // Crisp white left wall
        [[-1.94,1.8,1.94],[.12,3.4,.12],'#cbd5e1'], // Front-left pillar
        [[1.94,1.8,1.94],[.12,3.4,.12],'#cbd5e1'],  // Front-right pillar
        [[0,3.74,0],[4.15,.18,4.15],'#0f2544'],     // Navy roof canopy
        [[0,3.35,1.98],[4.08,.68,.2],'#0f2544'],    // Top navy banner fascia
        [[0,0.68,0.62],[1.85,.96,.62],'#f8fafc'],   // Front white reception counter
        [[0.72,0.68,0.62],[.45,.96,.64],'#0f2544'], // Counter navy accent block
        [[-1.48,0.52,0.95],[.52,.72,.52],'#f8fafc'],// Left product pedestal
        [[1.52,0.62,1.38],[.4,.9,.06],'#e2e8f0'],   // Small visiting card stand
        [[-0.88,1.92,-1.75],[1.88,1.12,.04],'#0f172a'], // Back-wall photo screen bezel
        [[0.58,2.02,-1.75],[.86,.55,.04],'#0f172a'],   // Back-wall video screen bezel
    ];
    const cyanAccents:[number[],number[]][]=[
        [[0,2.99,1.98],[4.08,.04,.22]],   // Fascia cyan LED strip
        [[0,1.17,0.62],[1.88,.04,.65]],   // Counter top cyan LED edge
        [[-1.48,0.18,0.95],[.54,.04,.54]] // Pedestal base cyan glow
    ];
    // Drei updates instance matrices after the batch is mounted, including after
    // the initially empty hall finishes loading. Three caches the first bounding
    // sphere and does not refresh it for those updates, which can hide a whole
    // booth batch when the camera turns away from that stale sphere. Keep these
    // small, hall-scoped batches visible; the GPU still clips off-screen triangles.
    return <>
        {structures.map(([offset,size,color],i)=><Instances key={i} frustumCulled={false} limit={50} userData={{booths}}><boxGeometry args={size as [number,number,number]}/><meshStandardMaterial color={color}/>{booths.map(b=>{const [x,z]=boothPosition(b.slotNumber);return <Instance key={b.boothId} position={[x+offset[0],offset[1],z+offset[2]]} onClick={e=>{e.stopPropagation();onBooth(b);}}/>;})}</Instances>)}
        {cyanAccents.map(([offset,size],i)=><Instances key={`c${i}`} frustumCulled={false} limit={50}><boxGeometry args={size as [number,number,number]}/><meshBasicMaterial color="#22d3ee" toneMapped={false}/>{booths.map(b=>{const [x,z]=boothPosition(b.slotNumber);return <Instance key={b.boothId} position={[x+offset[0],offset[1],z+offset[2]]}/>;})}</Instances>)}
    </>;
}

function Label({ at, children, size = 1, color = '#15313b' }: { at: [number, number, number]; children: string; size?: number; color?: string }) { return <Text font="/fonts/inter.woff" position={at} fontSize={size} color={color} anchorX="center" maxWidth={size < .5 ? 3.8 : 25} textAlign="center">{children}</Text> }
function Campus({ onHall }: { onHall: (id: string) => void }) {
    const trees = useMemo(() => Array.from({ length: 22 }, (_, i) => [(i % 2 ? 1 : -1) * 49, -52 + Math.floor(i / 2) * 12]), []);
    return <><Box at={[0, -.4, 10]} size={[115, .6, 155]} color="#c3d1bd" /><Box at={[0, -.05, 5]} size={[23, .2, 124]} color="#e0e5de" /><Box at={[0, .06, 5]} size={[2, .04, 124]} color="#b1bdb4" />
        {halls.map(h => {
            const [x, z] = hallPosition(h.order);
            const entranceDirection = x < 0 ? 1 : -1;
            return <group key={h.hallId} position={[x, 0, z]}>
                <Box at={[0, .05, 0]} size={[34, .2, 21]} color="#edf1ed" />
                <Box at={[0, 4, 0]} size={[30, 8, 17]} color="#f5f5eb" />
                <Box at={[0, 8.2, 0]} size={[31, .6, 18]} color="#153642" />
                <Box at={[0, 8.6, 0]} size={[27, .25, 14]} color="#789b63" />
                {/* Both rows open toward the central avenue, on the exterior wall. */}
                <group position={[entranceDirection * 15.15, 0, 0]} rotation={[0, entranceDirection * Math.PI / 2, 0]}>
                    <Box at={[0, 3.7, 0]} size={[14, 5.6, .3]} color="#173e4d" />
                    <Box at={[0, 2.8, .25]} size={[7, 5.5, .35]} color="#73b7c0" />
                    <Box at={[0, 6.3, .4]} size={[8, .18, .4]} color="#91efc6" />
                    <Label at={[0, 7, .5]} size={1.15}>{h.name.toUpperCase()}</Label>
                    <Label at={[0, 4.3, .52]} size={.55} color="#ffffff">{h.category}</Label>
                    <mesh position={[0, 3, .6]} userData={{ hallId: h.hallId }} onClick={e => { e.stopPropagation(); onHall(h.hallId); }} onPointerOver={() => document.body.style.cursor = 'pointer'} onPointerOut={() => document.body.style.cursor = 'auto'}>
                        <boxGeometry args={[8, 6, 1]} />
                        <meshBasicMaterial transparent opacity={0} />
                    </mesh>
                </group>
                <Box at={[entranceDirection * 16.1, .03, 0]} size={[3, .1, 5]} color="#e0e5de" />
            </group>;
        })}
        <group position={[0, 0, 67]}><Box at={[0, 3.5, 0]} size={[24, 7, 11]} color="#f8f7ed" /><Box at={[0, 7.2, 0]} size={[27, .6, 14]} color="#153642" /><Box at={[0, 3.1, 5.7]} size={[18, 5.8, .3]} color="#73aeb9" /><Label at={[0, 6.1, 5.95]} size={.9} color="#ffffff">Sivanfilms / RECEPTION</Label></group>
        {trees.map(([x, z], i) => <group key={i} position={[x, 0, z]}><Box at={[0, 1.4, 0]} size={[.55, 2.8, .55]} color="#877b60" /><mesh position={[0, 4, 0]}><icosahedronGeometry args={[2.4, 1]} /><meshStandardMaterial color={i % 2 ? '#4e7861' : '#63876a'} /></mesh></group>)}
        <Instances frustumCulled={false} limit={24}><boxGeometry args={[.35, 3.3, .35]} /><meshStandardMaterial color="#21434b" />{Array.from({ length: 24 }, (_, i) => <Instance key={i} position={[(i % 2 ? 1 : -1) * 11, 1.65, -54 + Math.floor(i / 2) * 10]} />)}</Instances>
    </>;
}
function ApprovedImage({id,at,size}:{id:string;at:[number,number,number];size:[number,number]}) { const [texture,setTexture]=useState<THREE.Texture|null>(null);useEffect(()=>{let live=true;let loaded:THREE.Texture|undefined;new THREE.TextureLoader().load(`${import.meta.env.VITE_API_URL||''}/api/public-assets/${id}?w=512`,t=>{loaded=t;t.colorSpace=THREE.SRGBColorSpace;if(live)setTexture(t);else t.dispose();},undefined,()=>{});return()=>{live=false;loaded?.dispose();};},[id]);return texture?<mesh position={at}><planeGeometry args={size}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>:null;}
function ZoneSignpost({ zone }: { zone: number }) {
    const start = (zone - 1) * 10 + 1;
    const end = zone * 10;
    const sub = `BOOTHS ${String(start).padStart(2, '0')}–${String(end).padStart(2, '0')}`;
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 176;
        const ctx = canvas.getContext('2d')!;
        ctx.clearRect(0, 0, 512, 176);

        const drawArrowSign = (inset: number) => {
            const left = 12 + inset;
            const top = 12 + inset;
            const bottom = 164 - inset;
            const midY = 88;
            const bodyRight = 415 - inset * 0.5;
            const tipX = 496 - inset * 1.2;
            const r = Math.max(8, 16 - inset);

            ctx.beginPath();
            ctx.moveTo(left + r, top);
            ctx.lineTo(bodyRight, top);
            ctx.quadraticCurveTo(bodyRight + 10, top, bodyRight + 18, top + 6);
            ctx.lineTo(tipX - 8, midY - 12);
            ctx.quadraticCurveTo(tipX + 4, midY, tipX - 8, midY + 12);
            ctx.lineTo(bodyRight + 18, bottom - 6);
            ctx.quadraticCurveTo(bodyRight + 10, bottom, bodyRight, bottom);
            ctx.lineTo(left + r, bottom);
            ctx.quadraticCurveTo(left, bottom, left, bottom - r);
            ctx.lineTo(left, top + r);
            ctx.quadraticCurveTo(left, top, left + r, top);
            ctx.closePath();
        };

        // Green road-sign body
        drawArrowSign(0);
        ctx.fillStyle = '#15733a';
        ctx.fill();

        // Crisp white inner border
        drawArrowSign(9);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Small mounting rivet dots
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(232, 26, 3.5, 0, Math.PI * 2);
        ctx.arc(232, 150, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Zone title & booth range subtitle
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 54px Georgia, serif';
        ctx.fillText(`ZONE ${zone}`, 225, 74);
        ctx.font = '600 22px Arial, sans-serif';
        ctx.fillStyle = '#e2f7ea';
        ctx.fillText(sub, 225, 126);

        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    }, [zone, sub]);
    useEffect(() => () => texture.dispose(), [texture]);

    const z = -30 + (zone - 1) * 15;
    return <group position={[-3.3, 0, z + 3.2]}>
        {/* Metallic pole */}
        <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 2.9, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
        </mesh>
        {/* Pole floor base */}
        <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.14, 0.17, 0.32, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.4} />
        </mesh>
        {/* Front & back directional sign faces */}
        <mesh position={[0.12, 2.38, 0.06]}>
            <planeGeometry args={[2.0, 0.68]} />
            <meshBasicMaterial map={texture} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
        <mesh position={[0.12, 2.38, -0.06]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[2.0, 0.68]} />
            <meshBasicMaterial map={texture} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
    </group>;
}

function Interior({ hallId, booths, onBooth }: { hallId: string; booths: Booth[]; onBooth: (b: Booth) => void }) {
    const shared = useBoothSharedTextures();
    useEffect(() => () => {
        shared.videoTex.dispose();
        shared.photoTex.dispose();
        shared.cardTex.dispose();
        shared.aboutTex.dispose();
    }, [shared]);

    return <>
        <Box at={[0, -.25, 0]} size={[68, .5, 84]} color="#e5e9e5" />{[-34, 34].map(x => <Box key={x} at={[x, 4, 0]} size={[.5, 8, 84]} color="#d1dcd9" />)}<Box at={[0, 4, -42]} size={[68, 8, .5]} color="#ecf0ea" /><Box at={[0, 4, 42]} size={[68, 8, .5]} color="#d1dcd9" /><Label at={[0, 7, -41.6]} size={2}>{`${hallId} / EXHIBITION HALL`}</Label>
        {[1, 2, 3, 4, 5].map(zone => <group key={zone}><Box at={[0, .02, -30 + (zone - 1) * 15]} size={[5, .04, 10]} color="#c8ddd5" /><ZoneSignpost zone={zone} /></group>)}
        <Instances frustumCulled={false} limit={50}><boxGeometry args={[4, .2, 4]} /><meshStandardMaterial color="#cbd5e1" />{booths.map(b => { const [x, z] = boothPosition(b.slotNumber); return <Instance key={b.boothId} position={[x, .12, z]} />; })}</Instances>
        <BoothStructures booths={booths} onBooth={onBooth}/>
        {booths.map(b => {
            const [x, z] = boothPosition(b.slotNumber);
            const title = b.publicProfile?.name || (b.status === 'available' ? 'AVAILABLE BOOTH' : b.boothId);
            return <group key={b.boothId} position={[x, 0, z]} userData={{ booth: b }} onClick={e => { e.stopPropagation(); onBooth(b); }} onPointerOver={() => document.body.style.cursor = 'pointer'} onPointerOut={() => document.body.style.cursor = 'auto'}>
                {/* Top Overhead Banner (Fascia) */}
                <CompanyFascia name={title} boothId={b.boothId} />
                {b.status === 'available' && <Label at={[0, 2.72, 2.02]} size={.2} color="#0284c7">Available</Label>}

                {/* Back Wall: Left Photo Showcase */}
                {b.publicProfile?.banner
                    ? <ApprovedImage id={b.publicProfile.banner} at={[-0.88, 1.92, -1.72]} size={[1.82, 1.06]} />
                    : <mesh position={[-0.88, 1.92, -1.72]}><planeGeometry args={[1.82, 1.06]} /><meshBasicMaterial map={shared.photoTex} toneMapped={false} /></mesh>}

                {/* Back Wall: Middle Video Player */}
                <mesh position={[0.58, 2.02, -1.72]}><planeGeometry args={[0.8, 0.49]} /><meshBasicMaterial map={shared.videoTex} toneMapped={false} /></mesh>

                {/* Back Wall: Right About Us Panel */}
                <AboutUsCard description={b.publicProfile?.description} fallbackTex={shared.aboutTex} />

                {/* Bottom Front Counter: Logo + Name */}
                {b.publicProfile?.logo
                    ? <>
                        <ApprovedImage id={b.publicProfile.logo} at={[-0.45, 0.68, 0.94]} size={[0.48, 0.48]} />
                        <Label at={[0.08, 0.68, 0.94]} size={0.13} color="#0f2544">{b.publicProfile.name}</Label>
                    </>
                    : <Label at={[-0.12, 0.68, 0.94]} size={0.16} color="#0f2544">{b.boothId}</Label>}

                {/* Right Front: Small Visiting Card Stand */}
                <mesh position={[1.52, 0.64, 1.42]}><planeGeometry args={[0.34, 0.82]} /><meshBasicMaterial map={shared.cardTex} toneMapped={false} /></mesh>

                {/* Left Pedestal: Product Showcase */}
                {b.publicProfile?.products?.[0]?.image && <ApprovedImage id={b.publicProfile.products[0].image} at={[-1.48, 1.25, 0.95]} size={[0.65, 0.55]} />}
            </group>;
        })}
    </>
}
function Navigation({ interior, active, motion, reset, target, touchMode=false }: { interior: boolean; active: boolean; motion: React.RefObject<Motion>; reset: number; target: Booth | null; touchMode?:boolean }) {
    const { camera, gl } = useThree(); const keys = useRef(new Set<string>()); const angles = useRef({ yaw: 0, pitch: 0 });
    useEffect(() => { camera.position.set(0, 2.6, interior ? 37 : 55); camera.lookAt(0, 2.6, 0); angles.current = { yaw: 0, pitch: 0 }; }, [camera, interior, reset]);
    useEffect(() => { if (target && interior) { const [x, z] = boothPosition(target.slotNumber); camera.position.set(x, 2.6, z + 5); angles.current = { yaw: 0, pitch: 0 }; camera.lookAt(x, 2.6, z); } }, [target, camera, interior]);
    useEffect(() => {
        const canvas = gl.domElement;
        let drag: { x: number; y: number; startX: number; startY: number } | null = null;
        let dragged = false;
        const previousCursor = canvas.style.cursor;
        const restingCursor = active && !touchMode ? 'grab' : 'auto';
        canvas.style.cursor = restingCursor;
        const down = (e: KeyboardEvent) => {
            if (!active || (e.target as HTMLElement)?.closest('input,select,textarea,[contenteditable="true"]')) return;
            const key = e.key.toLowerCase();
            if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) return;
            e.preventDefault(); keys.current.add(key);
        };
        const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
        const release = () => { drag = null; canvas.style.cursor = restingCursor; };
        const blur = () => { keys.current.clear(); release(); motion.current = { forward: 0, side: 0, lookX: 0, lookY: 0 }; };
        const start = (e: MouseEvent) => {
            dragged = false;
            if (!active || touchMode || e.button !== 0) return;
            canvas.style.cursor = 'grabbing';
            drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
        };
        const move = (e: MouseEvent) => {
            if (!drag) return;
            if (!(e.buttons & 1)) { release(); return; }
            if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) dragged = true;
            if (dragged) {
                angles.current.yaw -= (e.clientX - drag.x) * .003;
                angles.current.pitch = Math.max(-1.1, Math.min(1.1, angles.current.pitch - (e.clientY - drag.y) * .003));
            }
            drag.x = e.clientX; drag.y = e.clientY;
        };
        // A drag should look around without opening the booth underneath the cursor.
        const click = (e: MouseEvent) => { if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); } };
        window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
        window.addEventListener('focusin', blur); window.addEventListener('mouseup', release);
        document.addEventListener('mousemove', move); canvas.addEventListener('mousedown', start); canvas.addEventListener('click', click, true);
        return () => {
            window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur);
            window.removeEventListener('focusin', blur); window.removeEventListener('mouseup', release);
            document.removeEventListener('mousemove', move); canvas.removeEventListener('mousedown', start); canvas.removeEventListener('click', click, true); blur(); canvas.style.cursor = previousCursor;
        };
    }, [gl, active, touchMode, motion]);
    useFrame((_, dt) => { if (!active) return; const k = keys.current; const forward = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) + motion.current.forward; const side = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0) + motion.current.side; angles.current.yaw -= motion.current.lookX * dt * 1.7; angles.current.pitch = Math.max(-1.1, Math.min(1.1, angles.current.pitch + motion.current.lookY * dt)); const { yaw, pitch } = angles.current; camera.rotation.set(pitch, yaw, 0, 'YXZ'); const speed = Math.min(dt, .04) * 10 / Math.max(1, Math.hypot(forward, side)); const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed; const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed; if (canWalk(camera.position.x + dx, camera.position.z, interior)) camera.position.x += dx; if (canWalk(camera.position.x, camera.position.z + dz, interior)) camera.position.z += dz; }); return null;
}
export default function Scene({ preview = false, hallId, booths = [], onHall, onBooth, quality, active, motion, reset, target, touchMode=false }: { preview?: boolean; hallId?: string; booths?: Booth[]; onHall: (s: string) => void; onBooth: (b: Booth) => void; quality: string; active: boolean; motion: React.RefObject<Motion>; reset: number; target: Booth | null; touchMode?:boolean }) {
    const sceneId=hallId||'campus';const [ready,setReady]=useState('');const [measurement,setMeasurement]=useState('Measuring…');const diagnostics=import.meta.env.DEV&&new URLSearchParams(location.search).has('diagnostics');
    return <><Canvas dpr={quality === 'high' ? [1, 1.6] : 1} camera={{ position: preview ? [112, 105, 135] : [0, 2.6, 55], fov: preview ? 43 : 65, near: .1, far: 500 }} gl={{ antialias: quality === 'high', powerPreference: 'high-performance' }} onCreated={({ gl }) => gl.setClearColor('#c8deda')}><fog attach="fog" args={['#c8deda', 130, 330]} /><Resources><ambientLight intensity={1.5} /><hemisphereLight args={['#efffff', '#799782', 1.5]} /><directionalLight position={[40, 65, 35]} intensity={2.5} /><Suspense fallback={null}>{hallId ? <Interior hallId={hallId} booths={booths} onBooth={onBooth} /> : <Campus onHall={onHall} />}<Ready key={sceneId} onReady={()=>setReady(sceneId)}/></Suspense>{preview ? <OrbitControls target={[0, 0, 10]} enableZoom={false} enablePan={false} autoRotate={!matchMedia('(prefers-reduced-motion: reduce)').matches} autoRotateSpeed={.3} minPolarAngle={.3} maxPolarAngle={1.25} /> : <Navigation interior={!!hallId} active={active} motion={motion} reset={reset} target={target} touchMode={touchMode} />}{diagnostics && <Diagnostics onMeasure={setMeasurement}/>}</Resources></Canvas>{!preview&&active&&!touchMode&&<div aria-hidden="true" style={{position:'fixed',top:'50%',left:'50%',width:10,height:10,marginLeft:-5,marginTop:-5,borderRadius:'50%',border:'2px solid #0f2544',background:'rgba(34,211,238,0.85)',pointerEvents:'none',zIndex:20}}/>}{ready!==sceneId&&<div className="scene-loading-overlay" role="status">Loading exhibition geometry…</div>}{diagnostics&&<output className="performance-readout">{measurement}</output>}</>;
}
