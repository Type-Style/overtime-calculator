const dragonStates = [
    { name: 'bounce', probability: 11, emoji: '🐲' }, 
    { name: 'wiggle', probability: 9, emoji: '🐉' },  
    { name: 'sparkle', probability: 8, emoji: '✨' }, 
    { name: 'spin', probability: 8, emoji: '🐲' },    
    { name: 'shake', probability: 8, emoji: '🐉' },   
    { name: 'fly', probability: 8, emoji: '🐲' },     
    { name: 'pulse', probability: 7, emoji: '🐉' },   
    { name: 'wave', probability: 7, emoji: '🐲' },
    { name: 'drift', probability: 6, emoji: '🐲' },
    { name: 'flip', probability: 5, emoji: '🐉' },    
    { name: 'fire', probability: 5, emoji: '🔥' },    
    { name: 'spiral', probability: 4, emoji: '🐲' },  
    { name: 'orbit', probability: 4, emoji: '🐉' },   
    { name: 'teleport', probability: 4, emoji: '⚡' },
    { name: 'cosmic', probability: 3, emoji: '🌌' },  
    { name: 'rainbow', probability: 3, emoji: '🌈' }, 
    { name: 'grow', probability: 2, emoji: '🐲' },    
    { name: 'multiply', probability: 1, emoji: '🐲' } 
];

let seenAnimations = new Set();
let currentAnimation = null;

function initializeTracker() {
    const tracker = document.getElementById('animationTracker');
    tracker.innerHTML = '';
    
    dragonStates.forEach((state, index) => {
        const block = document.createElement('div');
        block.className = 'tracker-block';
        block.setAttribute('data-name', state.name);
        block.setAttribute('data-index', index);
        tracker.appendChild(block);
    });
    
    const saved = localStorage.getItem('seenAnimations');
    if (saved) {
        seenAnimations = new Set(JSON.parse(saved));
        updateTracker();
    }
}

function updateTracker() {
    const blocks = document.querySelectorAll('.tracker-block');
    blocks.forEach((block, index) => {
        const animationName = dragonStates[index].name;
        block.classList.remove('seen', 'active');
        
        if (currentAnimation === animationName) {
            block.classList.add('active');
        } else if (seenAnimations.has(animationName)) {
            block.classList.add('seen');
        }
    });
}

function saveSeenAnimations() {
    localStorage.setItem('seenAnimations', JSON.stringify([...seenAnimations]));
}

function activateDragon() {
    const dragon = document.getElementById('dragon');
    dragon.className = 'dragon';
    
    const random = Math.random() * 100;
    let cumulativeProbability = 0;
    let selectedState = dragonStates[0];
    
    for (const state of dragonStates) {
        cumulativeProbability += state.probability;
        if (random <= cumulativeProbability) {
            selectedState = state;
            break;
        }
    }
    
    seenAnimations.add(selectedState.name);
    currentAnimation = selectedState.name;
    saveSeenAnimations();
    updateTracker();
    
    setTimeout(() => {
        if (selectedState.name === 'fire') {
            dragon.classList.add('wiggle');
            const fire = document.createElement('div');
            fire.className = 'fire-effect';
            fire.textContent = '🔥';
            dragon.appendChild(fire);
            setTimeout(() => fire.remove(), 600);
        } else if (selectedState.name === 'rainbow') {
            dragon.classList.add('rainbow');
            const originalEmoji = dragon.textContent;
            dragon.textContent = '🦄';
            setTimeout(() => {
                dragon.textContent = originalEmoji;
            }, 2000);
        } else if (selectedState.name === 'cosmic') {
            dragon.classList.add('cosmic');
            const originalEmoji = dragon.textContent;
            for (let i = 0; i < 8; i++) {
                setTimeout(() => {
                    const star = document.createElement('div');
                    star.className = 'fire-effect';
                    star.textContent = '✨';
                    star.style.animation = `fireEffect ${0.8 + Math.random() * 0.4}s ease forwards`;
                    star.style.transform = `rotate(${i * 45}deg)`;
                    dragon.appendChild(star);
                    setTimeout(() => star.remove(), 1000);
                }, i * 150);
            }
            setTimeout(() => {
                dragon.textContent = '🌌';
                setTimeout(() => {
                    dragon.textContent = originalEmoji;
                }, 1000);
            }, 1000);
        } else if (selectedState.name === 'grow') {
            dragon.classList.add('grow');
        } else if (selectedState.name === 'sparkle') {
            dragon.classList.add('sparkle');
            // Create sparkles around the dragon
            for (let i = 0; i < 12; i++) {
                setTimeout(() => {
                    const sparkle = document.createElement('div');
                    sparkle.className = 'fire-effect';
                    sparkle.textContent = '✨';
                    sparkle.style.animation = `fireEffect ${0.5 + Math.random() * 0.3}s ease forwards`;
                    sparkle.style.transform = `rotate(${i * 30}deg)`;
                    dragon.appendChild(sparkle);
                    setTimeout(() => sparkle.remove(), 800);
                }, i * 80);
            }
        } else if (selectedState.name === 'glitch') {
            dragon.classList.add('glitch');
            dragon.textContent = '⚡';
            setTimeout(() => {
                dragon.textContent = '🐲';
            }, 800);
        } else if (selectedState.name === 'multiply') {
            dragon.classList.add('pulse');
            const positions = [
                { x: -60, y: -40 },
                { x: 60, y: -40 },
                { x: -70, y: 20 },
                { x: 70, y: 20 },
                { x: 0, y: -70 }
            ];
            const emojis = ['🐲', '🐉', '🐲', '🐉', '🐲'];
            
            positions.forEach((pos, index) => {
                setTimeout(() => {
                    const clone = document.createElement('div');
                    clone.className = 'clone-dragon';
                    clone.textContent = emojis[index];
                    clone.style.left = `${pos.x}px`;
                    clone.style.top = `${pos.y}px`;
                    dragon.appendChild(clone);
                    setTimeout(() => clone.remove(), 1500);
                }, index * 100);
            });
        } else {
            dragon.classList.add(selectedState.name);
        }
    }, 10);
    
    setTimeout(() => {
        dragon.className = 'dragon';
        currentAnimation = null;
        updateTracker();
    }, 3000);
}
