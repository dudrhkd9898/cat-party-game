import sys, numpy as np, soundfile as sf, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
F=sys.argv[2:]; fig,ax=plt.subplots(len(F)*2,1,figsize=(15,3.3*len(F)),gridspec_kw={'height_ratios':[3,1]*len(F)})
for i,f in enumerate(F):
    x,sr=sf.read(f); a=ax[i*2]; a.specgram(x+1e-7*np.random.randn(len(x)),NFFT=1024,Fs=sr,noverlap=900,vmin=-110,vmax=-30,cmap='magma'); a.set_ylim(0,8000); a.set_title(f.split('/')[-1],fontsize=8); ax[i*2+1].plot(np.arange(len(x))/sr,x,lw=.4); ax[i*2+1].set_xlim(0,len(x)/sr); ax[i*2+1].set_ylim(-1,1)
plt.tight_layout(); plt.savefig(sys.argv[1],dpi=80)
